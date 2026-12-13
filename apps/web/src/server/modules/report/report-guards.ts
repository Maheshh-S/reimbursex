import type { PrismaClient } from "@reimbursex/db";
import { isSafeExternalUrl } from "@/server/shared/url-safety";

const GSTIN_REGEX = /\b([0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z])\b/g;
const GSTIN_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * Validates a 15-character Indian GSTIN using the official Mod-36 checksum.
 */
export function validateIndianGstin(raw: string): boolean {
	const gstin = raw.trim().toUpperCase();
	if (!/^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) {
		return false;
	}

	let sum = 0;
	for (let i = 0; i < 14; i++) {
		const codePoint = GSTIN_CHARS.indexOf(gstin[i] ?? "");
		if (codePoint === -1) return false;
		const factor = i % 2 === 0 ? 1 : 2;
		const product = codePoint * factor;
		sum += Math.floor(product / 36) + (product % 36);
	}

	const expectedCheck = GSTIN_CHARS[(36 - (sum % 36)) % 36];
	return gstin[14] === expectedCheck;
}

export function extractGstinsFromTexts(
	texts: Array<string | null | undefined>,
): Array<{ gstin: string; valid: boolean }> {
	const seen = new Set<string>();
	const results: Array<{ gstin: string; valid: boolean }> = [];

	for (const text of texts) {
		if (!text) continue;
		const matches = text.toUpperCase().match(GSTIN_REGEX);
		if (!matches) continue;
		for (const gstin of matches) {
			if (seen.has(gstin)) continue;
			seen.add(gstin);
			results.push({ gstin, valid: validateIndianGstin(gstin) });
		}
	}

	return results;
}

export type DuplicateMatch = {
	reportId: string;
	tag: number;
	title: string;
	reason: string;
};

/**
 * Flags other non-rejected reports in the same organization that share an
 * identical expense amount within ±2 days or an identical attachment filename.
 */
export async function findPotentialDuplicateReports(
	db: PrismaClient,
	input: {
		organizationId: string;
		reportId: string;
		expenses: Array<{
			amount: number | string | { toString(): string };
			startDate: Date;
			attachments?: Array<{ originalName: string }>;
		}>;
	},
): Promise<DuplicateMatch[]> {
	if (input.expenses.length === 0) return [];

	const amounts = input.expenses.map((e) => Number(e.amount));
	const attachmentNames = input.expenses
		.flatMap((e) => e.attachments ?? [])
		.map((a) => a.originalName);

	const candidates = await db.report.findMany({
		where: {
			organizationId: input.organizationId,
			id: { not: input.reportId },
			status: { not: "REJECTED" },
			expenses: {
				some: {
					OR: [
						{ amount: { in: amounts } },
						...(attachmentNames.length > 0
							? [
									{
										attachments: {
											some: { originalName: { in: attachmentNames } },
										},
									},
								]
							: []),
					],
				},
			},
		},
		select: {
			id: true,
			tag: true,
			title: true,
			expenses: {
				select: {
					amount: true,
					startDate: true,
					attachments: { select: { originalName: true } },
				},
			},
		},
		take: 10,
	});

	const matches: DuplicateMatch[] = [];
	const TWO_DAYS_MS = 2 * 86400_000;

	for (const candidate of candidates) {
		let reason: string | null = null;
		for (const myExp of input.expenses) {
			const myAmt = Number(myExp.amount);
			const myTime = new Date(myExp.startDate).getTime();
			const myFiles = new Set(
				(myExp.attachments ?? []).map((a) => a.originalName),
			);

			for (const otherExp of candidate.expenses) {
				const sameFile = otherExp.attachments.find((a) =>
					myFiles.has(a.originalName),
				);
				if (sameFile) {
					reason = `Same receipt file (${sameFile.originalName})`;
					break;
				}
				if (
					Number(otherExp.amount) === myAmt &&
					Math.abs(new Date(otherExp.startDate).getTime() - myTime) <= TWO_DAYS_MS
				) {
					reason = `Matching ₹${myAmt.toLocaleString("en-IN")} amount within 2 days`;
					break;
				}
			}
			if (reason) break;
		}

		if (reason) {
			matches.push({
				reportId: candidate.id,
				tag: candidate.tag,
				title: candidate.title,
				reason,
			});
		}
	}

	return matches;
}

export type CostUnitBudgetStatus = {
	costUnitId: string;
	tag: string;
	title: string;
	budgetLimit: number | null;
	currentSpend: number;
	utilizationPct: number | null;
	overBudget: boolean;
};

export async function getCostUnitBudgetStatus(
	db: PrismaClient,
	input: { organizationId: string; costUnitId: string },
): Promise<CostUnitBudgetStatus | null> {
	const costUnit = await db.costUnit.findFirst({
		where: { id: input.costUnitId, organizationId: input.organizationId },
		select: { id: true, tag: true, title: true, budgetLimit: true },
	});
	if (!costUnit) return null;

	const agg = await db.expense.aggregate({
		where: {
			report: {
				organizationId: input.organizationId,
				costUnitId: input.costUnitId,
				status: { in: ["PENDING_APPROVAL", "ACCEPTED", "PAID"] },
			},
		},
		_sum: { amount: true },
	});

	const currentSpend = Number(agg._sum.amount ?? 0);
	const budgetLimit =
		costUnit.budgetLimit !== null ? Number(costUnit.budgetLimit) : null;
	const utilizationPct =
		budgetLimit && budgetLimit > 0
			? Math.round((currentSpend / budgetLimit) * 100)
			: null;

	return {
		costUnitId: costUnit.id,
		tag: costUnit.tag,
		title: costUnit.title,
		budgetLimit,
		currentSpend,
		utilizationPct,
		overBudget: budgetLimit !== null && currentSpend > budgetLimit,
	};
}

/**
 * Dispatches a Slack/Discord/custom JSON webhook notification without blocking
 * the caller on slow endpoints or network failures.
 */
export async function dispatchOrgWebhook(
	webhookUrl: string | null | undefined,
	message: { title: string; body: string },
): Promise<boolean> {
	const url = webhookUrl?.trim();
	if (!url || !isSafeExternalUrl(url).ok) return false;

	try {
		const res = await fetch(url, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				// Compatible with Slack (`text`) and Discord (`content`)
				text: `*${message.title}*\n${message.body}`,
				content: `**${message.title}**\n${message.body}`,
			}),
			signal: AbortSignal.timeout(3000),
		});
		return res.ok;
	} catch {
		return false;
	}
}
