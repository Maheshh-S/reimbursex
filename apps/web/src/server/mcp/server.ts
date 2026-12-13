import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type ExpenseType, ReportStatus } from "@reimbursex/db/enums";
import { decryptBankingDetails } from "@reimbursex/encryption";
import { z } from "zod";
import { env } from "@/env";
import { db } from "@/server/db";
import { convertAmount, getExchangeRate } from "@/server/modules/fx/fx.service";
import {
	extractGstinsFromTexts,
	findPotentialDuplicateReports,
	getCostUnitBudgetStatus,
} from "@/server/modules/report/report-guards";
import type { McpAuthContext } from "./auth";

function formatInr(amount: number): string {
	return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function getEncryptionKey(): Buffer {
	return Buffer.from(env.SECRET_ENCRYPTION_KEY, "base64");
}

function isAdminRole(role: string): boolean {
	return role === "owner" || role === "admin";
}

function parseDateInput(value?: string): Date {
	if (!value) return new Date();
	const parsed = new Date(value);
	return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

/**
 * Creates a fresh per-request McpServer bound to the authenticated user & organization.
 * Zero AI keys or LLM calls inside — the client (Claude, ChatGPT, Cursor, etc.) does all reasoning.
 */
export function createReimburseXMcpServer(auth: McpAuthContext): McpServer {
	const server = new McpServer({
		name: "ReimburseX",
		version: "1.0.0",
	});

	// ── Resource: Organization Reimbursement Policy ─────────────────────
	server.registerResource(
		"organization-policy",
		"reimbursex://policy",
		{
			title: "ReimburseX Organization Policy & INR Rates",
			description:
				"Active cost centers and reimbursement allowance rates (INR ₹) for this organization.",
			mimeType: "application/json",
		},
		async (uri) => {
			const [settings, costUnits] = await Promise.all([
				db.settings.findUnique({
					where: { organizationId: auth.organizationId },
				}),
				db.costUnit.findMany({
					where: { organizationId: auth.organizationId, status: "ACTIVE" },
					select: { id: true, tag: true, title: true, examples: true },
					orderBy: { tag: "asc" },
				}),
			]);

			return {
				contents: [
					{
						uri: uri.href,
						text: JSON.stringify(
							{
								organization: auth.organizationName,
								currency: "INR (₹)",
								rates: {
									kilometerRateInr: Number(settings?.kilometerRate ?? 12),
									dailyFoodAllowanceInr: Number(settings?.dailyFoodAllowance ?? 800),
									breakfastDeductionInr: Number(settings?.breakfastDeduction ?? 150),
									lunchDeductionInr: Number(settings?.lunchDeduction ?? 300),
									dinnerDeductionInr: Number(settings?.dinnerDeduction ?? 350),
								},
								activeCostCenters: costUnits,
							},
							null,
							2,
						),
					},
				],
			};
		},
	);

	// ── Prompt: File Expense from Receipt ───────────────────────────────
	server.registerPrompt(
		"file-expense-from-receipt",
		{
			title: "File Expense Report from Receipt or Description",
			description:
				"Guides the AI assistant to parse a receipt or trip description, match a Cost Center, and create an INR expense report in ReimburseX.",
			argsSchema: {
				details: z.string().describe("Expense description or receipt text/details"),
			},
		},
		({ details }) => ({
			messages: [
				{
					role: "user",
					content: {
						type: "text",
						text: [
							"You are helping a user file an expense reimbursement in ReimburseX (currency: Indian Rupees ₹).",
							"1. Call `list_cost_centers` and `list_bank_accounts` first to get valid IDs and INR allowance rates.",
							"2. Match the expense to the best Cost Center and calculate the exact INR amount.",
							"3. Call `create_expense_report` with itemized expenses and return the report ID and total in ₹.",
							"",
							`User request: ${details}`,
						].join("\n"),
					},
				},
			],
		}),
	);

	// ── 1. list_cost_centers ────────────────────────────────────────────
	server.registerTool(
		"list_cost_centers",
		{
			title: "List Cost Centers & Policy Rates",
			description:
				"Returns active cost centers (e.g., ENG-01, TRV-02) and INR reimbursement rates (per-km travel rate and daily meal per diem) for the organization.",
			inputSchema: {},
		},
		async () => {
			const [costUnits, settings] = await Promise.all([
				db.costUnit.findMany({
					where: { organizationId: auth.organizationId, status: "ACTIVE" },
					select: {
						id: true,
						tag: true,
						title: true,
						examples: true,
						costUnitGroup: { select: { title: true } },
					},
					orderBy: { tag: "asc" },
				}),
				db.settings.findUnique({
					where: { organizationId: auth.organizationId },
				}),
			]);

			const payload = {
				organization: auth.organizationName,
				currency: "INR",
				rates: {
					kilometerRate: Number(settings?.kilometerRate ?? 12),
					dailyFoodAllowance: Number(settings?.dailyFoodAllowance ?? 800),
					breakfastDeduction: Number(settings?.breakfastDeduction ?? 150),
					lunchDeduction: Number(settings?.lunchDeduction ?? 300),
					dinnerDeduction: Number(settings?.dinnerDeduction ?? 350),
				},
				costCenters: costUnits.map((c) => ({
					id: c.id,
					tag: c.tag,
					title: c.title,
					group: c.costUnitGroup?.title ?? null,
					examples: c.examples,
				})),
			};

			return {
				content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
			};
		},
	);

	// ── 2. list_bank_accounts ───────────────────────────────────────────
	server.registerTool(
		"list_bank_accounts",
		{
			title: "List Saved Indian Bank / UPI Accounts",
			description:
				"Lists the user's saved payout methods (UPI IDs or Indian Bank Account / IFSC) needed when creating an expense report.",
			inputSchema: {},
		},
		async () => {
			const accounts = await db.bankingDetails.findMany({
				where: { userId: auth.userId },
				select: { id: true, title: true, iban: true, fullName: true },
				orderBy: { createdAt: "asc" },
			});

			const key = getEncryptionKey();
			const decrypted = accounts.map((a) => {
				try {
					const d = decryptBankingDetails(
						{ iban: a.iban, fullName: a.fullName },
						key,
					);
					return {
						id: a.id,
						title: a.title,
						upiOrAccount: d.iban,
						accountHolder: d.fullName,
					};
				} catch {
					return {
						id: a.id,
						title: a.title,
						upiOrAccount: "Encrypted",
						accountHolder: auth.userName,
					};
				}
			});

			return {
				content: [{ type: "text", text: JSON.stringify(decrypted, null, 2) }],
			};
		},
	);

	// ── 3. list_expense_reports ─────────────────────────────────────────
	server.registerTool(
		"list_expense_reports",
		{
			title: "List Expense Reports",
			description:
				"Lists expense reports in the organization, optionally filtered by status or limited to the current user's reports.",
			inputSchema: {
				status: z
					.enum([
						"DRAFT",
						"PENDING_APPROVAL",
						"NEEDS_REVISION",
						"ACCEPTED",
						"REJECTED",
						"PAID",
					])
					.optional()
					.describe("Filter by report status"),
				onlyMine: z
					.boolean()
					.optional()
					.describe("If true, only return reports owned by the current user"),
				limit: z.number().int().min(1).max(50).optional(),
			},
		},
		async ({ status, onlyMine, limit = 20 }) => {
			const canSeeAll = isAdminRole(auth.orgRole) && !onlyMine;
			const reports = await db.report.findMany({
				where: {
					organizationId: auth.organizationId,
					...(status ? { status: status as ReportStatus } : {}),
					...(canSeeAll ? {} : { ownerId: auth.userId }),
				},
				include: {
					owner: { select: { name: true, email: true } },
					costUnit: { select: { tag: true, title: true } },
					expenses: { select: { amount: true } },
				},
				orderBy: { createdAt: "desc" },
				take: limit,
			});

			const list = reports.map((r) => {
				const totalInr = r.expenses.reduce((sum, e) => sum + Number(e.amount), 0);
				return {
					id: r.id,
					tag: `#${r.tag}`,
					title: r.title,
					status: r.status,
					totalInr,
					totalFormatted: formatInr(totalInr),
					costCenter: `${r.costUnit.tag} · ${r.costUnit.title}`,
					owner: r.owner.name ?? r.owner.email,
					expenseCount: r.expenses.length,
					createdAt: r.createdAt.toISOString(),
				};
			});

			return {
				content: [{ type: "text", text: JSON.stringify(list, null, 2) }],
			};
		},
	);

	// ── 4. get_expense_report ───────────────────────────────────────────
	server.registerTool(
		"get_expense_report",
		{
			title: "Get Expense Report Details",
			description:
				"Fetches full itemized expenses, dates, and status for a specific expense report by its ID.",
			inputSchema: {
				reportId: z.string().min(1).describe("The expense report ID"),
			},
		},
		async ({ reportId }) => {
			const report = await db.report.findFirst({
				where: { id: reportId, organizationId: auth.organizationId },
				include: {
					owner: { select: { name: true, email: true } },
					costUnit: { select: { tag: true, title: true } },
					expenses: {
						include: { travelDetail: true, foodDetail: true },
						orderBy: { startDate: "asc" },
					},
				},
			});

			if (!report) {
				return {
					isError: true,
					content: [{ type: "text", text: `Report "${reportId}" not found.` }],
				};
			}

			const totalInr = report.expenses.reduce(
				(sum, e) => sum + Number(e.amount),
				0,
			);

			return {
				content: [
					{
						type: "text",
						text: JSON.stringify(
							{
								id: report.id,
								tag: `#${report.tag}`,
								title: report.title,
								description: report.description,
								status: report.status,
								totalInr,
								totalFormatted: formatInr(totalInr),
								costCenter: `${report.costUnit.tag} · ${report.costUnit.title}`,
								owner: report.owner.name ?? report.owner.email,
								expenses: report.expenses.map((e) => ({
									id: e.id,
									type: e.type,
									description: e.description,
									amountInr: Number(e.amount),
									startDate: e.startDate.toISOString().slice(0, 10),
									endDate: e.endDate.toISOString().slice(0, 10),
									travelDetail: e.travelDetail
										? {
												from: e.travelDetail.from,
												to: e.travelDetail.to,
												distanceKm: Number(e.travelDetail.distance),
											}
										: null,
									foodDetail: e.foodDetail
										? {
												days: e.foodDetail.days,
												breakfastDeductions: e.foodDetail.breakfastDeduction,
												lunchDeductions: e.foodDetail.lunchDeduction,
												dinnerDeductions: e.foodDetail.dinnerDeduction,
											}
										: null,
								})),
							},
							null,
							2,
						),
					},
				],
			};
		},
	);

	// ── 5. create_expense_report ────────────────────────────────────────
	server.registerTool(
		"create_expense_report",
		{
			title: "Create Expense Report (INR)",
			description:
				"Creates a new expense report in ReimburseX with optional itemized expenses (RECEIPT, TRAVEL, or FOOD) in Indian Rupees (₹). Can also submit immediately for approval.",
			inputSchema: {
				title: z
					.string()
					.min(1)
					.describe("Clear report title, e.g. 'Bengaluru Airport Cab'"),
				description: z.string().optional().describe("Optional summary/context"),
				costCenterTagOrId: z
					.string()
					.optional()
					.describe(
						"Cost Center tag (e.g. 'TRV-02', 'ENG-01') or ID. Defaults to the first active cost center.",
					),
				bankAccountId: z
					.string()
					.optional()
					.describe(
						"Payout account ID from list_bank_accounts. Defaults to user's primary saved account.",
					),
				submitForApproval: z
					.boolean()
					.optional()
					.describe("If true, submits the report immediately (PENDING_APPROVAL)"),
				expenses: z
					.array(
						z.object({
							type: z.enum(["RECEIPT", "TRAVEL", "FOOD"]),
							description: z.string().min(1),
							amountInr: z
								.number()
								.nonnegative()
								.optional()
								.describe(
									"Expense amount in `currency` (or org base currency if omitted). Auto-calculated for TRAVEL/FOOD if omitted.",
								),
							currency: z
								.string()
								.trim()
								.toUpperCase()
								.length(3)
								.optional()
								.describe(
									"ISO 4217 currency code (e.g. INR, USD, EUR, GBP). Automatically converted to org base currency using live FX rate.",
								),
							date: z
								.string()
								.optional()
								.describe("ISO date YYYY-MM-DD (defaults to today)"),
							from: z.string().optional().describe("For TRAVEL: origin city/place"),
							to: z.string().optional().describe("For TRAVEL: destination"),
							distanceKm: z
								.number()
								.positive()
								.optional()
								.describe("For TRAVEL: distance in km"),
							days: z
								.number()
								.int()
								.positive()
								.optional()
								.describe("For FOOD: number of days"),
						}),
					)
					.optional(),
			},
		},
		async ({
			title,
			description,
			costCenterTagOrId,
			bankAccountId,
			submitForApproval = false,
			expenses = [],
		}) => {
			// Resolve cost center
			const costUnit = costCenterTagOrId
				? await db.costUnit.findFirst({
						where: {
							organizationId: auth.organizationId,
							status: "ACTIVE",
							OR: [{ id: costCenterTagOrId }, { tag: costCenterTagOrId }],
						},
					})
				: await db.costUnit.findFirst({
						where: { organizationId: auth.organizationId, status: "ACTIVE" },
						orderBy: { tag: "asc" },
					});

			if (!costUnit) {
				return {
					isError: true,
					content: [
						{
							type: "text",
							text:
								"No active cost center found. Create a cost center in Organization Settings first.",
						},
					],
				};
			}

			// Resolve bank account
			const banking = bankAccountId
				? await db.bankingDetails.findFirst({
						where: { id: bankAccountId, userId: auth.userId },
					})
				: await db.bankingDetails.findFirst({
						where: { userId: auth.userId },
						orderBy: { createdAt: "asc" },
					});

			const settings = await db.settings.findUnique({
				where: { organizationId: auth.organizationId },
			});
			const orgInfo = await db.organization.findUnique({
				where: { id: auth.organizationId },
				select: { baseCurrency: true },
			});
			const baseCurrency = orgInfo?.baseCurrency ?? "INR";
			const kmRate = Number(settings?.kilometerRate ?? 12);
			const foodRate = Number(settings?.dailyFoodAllowance ?? 800);

			// Pre-resolve live FX rates outside the DB transaction
			const resolvedExpenses = await Promise.all(
				expenses.map(async (item) => {
					const originalCurrency = (item.currency ?? baseCurrency).toUpperCase();
					let rawAmount = item.amountInr ?? 0;
					if (item.type === "TRAVEL" && !item.amountInr && item.distanceKm) {
						rawAmount = Number((item.distanceKm * kmRate).toFixed(2));
					} else if (item.type === "FOOD" && !item.amountInr) {
						rawAmount = Number(((item.days ?? 1) * foodRate).toFixed(2));
					}
					const quote = await getExchangeRate(originalCurrency, baseCurrency);
					const convertedAmount =
						originalCurrency === baseCurrency
							? rawAmount
							: convertAmount(rawAmount, quote.rate);
					return {
						item,
						originalAmount: rawAmount,
						originalCurrency,
						fxRate: quote.rate,
						amount: convertedAmount,
					};
				}),
			);

			const created = await db.$transaction(async (tx) => {
				const org = await tx.organization.update({
					where: { id: auth.organizationId },
					data: { reportCounter: { increment: 1 } },
					select: { reportCounter: true },
				});

				const status: ReportStatus = submitForApproval
					? ReportStatus.PENDING_APPROVAL
					: ReportStatus.DRAFT;

				const report = await tx.report.create({
					data: {
						tag: org.reportCounter,
						title,
						description: description ?? null,
						status,
						organizationId: auth.organizationId,
						costUnitId: costUnit.id,
						ownerId: auth.userId,
						bankingDetailsId: banking?.id ?? null,
					},
				});

				if (submitForApproval && banking) {
					await tx.reportBankingSnapshot.create({
						data: {
							reportId: report.id,
							iban: banking.iban,
							fullName: banking.fullName,
						},
					});
				}

				let total = 0;
				for (const resolved of resolvedExpenses) {
					const { item, originalAmount, originalCurrency, fxRate, amount } =
						resolved;
					const d = parseDateInput(item.date);
					total += amount;

					const exp = await tx.expense.create({
						data: {
							reportId: report.id,
							description: item.description,
							amount,
							originalAmount,
							originalCurrency,
							fxRate,
							startDate: d,
							endDate: d,
							type: item.type as ExpenseType,
						},
					});

					if (item.type === "TRAVEL") {
						await tx.travelExpenseDetail.create({
							data: {
								expenseId: exp.id,
								from: item.from ?? "Origin",
								to: item.to ?? "Destination",
								distance: item.distanceKm ?? 0,
							},
						});
					} else if (item.type === "FOOD") {
						await tx.foodExpenseDetail.create({
							data: {
								expenseId: exp.id,
								days: item.days ?? 1,
								breakfastDeduction: 0,
								lunchDeduction: 0,
								dinnerDeduction: 0,
							},
						});
					}
				}

				return { report, total };
			});

			return {
				content: [
					{
						type: "text",
						text: JSON.stringify(
							{
								created: true,
								id: created.report.id,
								tag: `#${created.report.tag}`,
								title: created.report.title,
								status: created.report.status,
								costCenter: `${costUnit.tag} · ${costUnit.title}`,
								totalInr: created.total,
								totalFormatted: formatInr(created.total),
								expenseCount: expenses.length,
							},
							null,
							2,
						),
					},
				],
			};
		},
	);

	// ── 6. add_expense_to_report ────────────────────────────────────────
	server.registerTool(
		"add_expense_to_report",
		{
			title: "Add Expense Item to Report",
			description:
				"Adds a new itemized RECEIPT, TRAVEL, or FOOD expense in INR (₹) to an existing DRAFT or NEEDS_REVISION report.",
			inputSchema: {
				reportId: z.string().min(1),
				type: z.enum(["RECEIPT", "TRAVEL", "FOOD"]),
				description: z.string().min(1),
				amountInr: z.number().nonnegative().optional(),
				date: z.string().optional(),
				from: z.string().optional(),
				to: z.string().optional(),
				distanceKm: z.number().positive().optional(),
				days: z.number().int().positive().optional(),
			},
		},
		async (input) => {
			const report = await db.report.findFirst({
				where: {
					id: input.reportId,
					organizationId: auth.organizationId,
					ownerId: auth.userId,
				},
			});
			if (!report) {
				return {
					isError: true,
					content: [{ type: "text", text: "Report not found or not owned by you." }],
				};
			}
			if (report.status !== "DRAFT" && report.status !== "NEEDS_REVISION") {
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `Cannot add expenses when report status is ${report.status}.`,
						},
					],
				};
			}

			const settings = await db.settings.findUnique({
				where: { organizationId: auth.organizationId },
			});
			let amount = input.amountInr ?? 0;
			if (input.type === "TRAVEL" && !input.amountInr && input.distanceKm) {
				amount = Number(
					(input.distanceKm * Number(settings?.kilometerRate ?? 12)).toFixed(2),
				);
			} else if (input.type === "FOOD" && !input.amountInr) {
				amount = Number(
					((input.days ?? 1) * Number(settings?.dailyFoodAllowance ?? 800)).toFixed(
						2,
					),
				);
			}

			const d = parseDateInput(input.date);
			const exp = await db.expense.create({
				data: {
					reportId: report.id,
					description: input.description,
					amount,
					startDate: d,
					endDate: d,
					type: input.type as ExpenseType,
				},
			});

			if (input.type === "TRAVEL") {
				await db.travelExpenseDetail.create({
					data: {
						expenseId: exp.id,
						from: input.from ?? "Origin",
						to: input.to ?? "Destination",
						distance: input.distanceKm ?? 0,
					},
				});
			} else if (input.type === "FOOD") {
				await db.foodExpenseDetail.create({
					data: {
						expenseId: exp.id,
						days: input.days ?? 1,
						breakfastDeduction: 0,
						lunchDeduction: 0,
						dinnerDeduction: 0,
					},
				});
			}

			return {
				content: [
					{
						type: "text",
						text: JSON.stringify(
							{
								added: true,
								expenseId: exp.id,
								reportId: report.id,
								amountInr: amount,
								amountFormatted: formatInr(amount),
							},
							null,
							2,
						),
					},
				],
			};
		},
	);

	// ── 7. submit_expense_report ────────────────────────────────────────
	server.registerTool(
		"submit_expense_report",
		{
			title: "Submit Expense Report for Approval",
			description:
				"Submits a DRAFT or NEEDS_REVISION expense report for admin review.",
			inputSchema: {
				reportId: z.string().min(1),
			},
		},
		async ({ reportId }) => {
			const report = await db.report.findFirst({
				where: {
					id: reportId,
					organizationId: auth.organizationId,
					ownerId: auth.userId,
				},
				include: { bankingDetails: true },
			});
			if (!report) {
				return {
					isError: true,
					content: [{ type: "text", text: "Report not found." }],
				};
			}

			const updated = await db.$transaction(async (tx) => {
				if (report.bankingDetails) {
					await tx.reportBankingSnapshot.upsert({
						where: { reportId: report.id },
						create: {
							reportId: report.id,
							iban: report.bankingDetails.iban,
							fullName: report.bankingDetails.fullName,
						},
						update: {
							iban: report.bankingDetails.iban,
							fullName: report.bankingDetails.fullName,
						},
					});
				}
				return tx.report.update({
					where: { id: report.id },
					data: { status: ReportStatus.PENDING_APPROVAL },
				});
			});

			return {
				content: [
					{
						type: "text",
						text: JSON.stringify(
							{
								submitted: true,
								id: updated.id,
								tag: `#${updated.tag}`,
								status: updated.status,
							},
							null,
							2,
						),
					},
				],
			};
		},
	);

	// ── 8. review_expense_report ────────────────────────────────────────
	server.registerTool(
		"review_expense_report",
		{
			title: "Review / Approve / Pay Expense Report (Admin)",
			description:
				"Admin action to transition an expense report to ACCEPTED, NEEDS_REVISION, REJECTED, or PAID.",
			inputSchema: {
				reportId: z.string().min(1),
				decision: z.enum(["ACCEPTED", "NEEDS_REVISION", "REJECTED", "PAID"]),
			},
		},
		async ({ reportId, decision }) => {
			if (!isAdminRole(auth.orgRole)) {
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: "Only organization admins or owners can review reports.",
						},
					],
				};
			}

			const report = await db.report.findFirst({
				where: { id: reportId, organizationId: auth.organizationId },
			});
			if (!report) {
				return {
					isError: true,
					content: [{ type: "text", text: "Report not found." }],
				};
			}

			const updated = await db.report.update({
				where: { id: report.id },
				data: {
					status: decision as ReportStatus,
					...(decision === "PAID" ? { paidAt: new Date() } : {}),
				},
			});

			return {
				content: [
					{
						type: "text",
						text: JSON.stringify(
							{
								updated: true,
								id: updated.id,
								tag: `#${updated.tag}`,
								status: updated.status,
							},
							null,
							2,
						),
					},
				],
			};
		},
	);

	// ── 9. get_spend_analytics ──────────────────────────────────────────
	server.registerTool(
		"get_spend_analytics",
		{
			title: "Get Organization Spend Analytics (INR)",
			description:
				"Returns total submitted, reimbursed (paid), pending, and rejected spend in INR (₹) plus breakdown by Cost Center and Expense Type.",
			inputSchema: {},
		},
		async () => {
			const reports = await db.report.findMany({
				where: { organizationId: auth.organizationId },
				include: {
					costUnit: { select: { tag: true, title: true } },
					expenses: { select: { amount: true, type: true } },
				},
			});

			let totalSubmitted = 0;
			let totalReimbursed = 0;
			let totalPending = 0;
			let totalRejected = 0;
			const byCostCenter: Record<string, number> = {};
			const byType: Record<string, number> = {};

			for (const r of reports) {
				const sum = r.expenses.reduce((s, e) => s + Number(e.amount), 0);
				if (r.status !== "DRAFT") totalSubmitted += sum;
				if (r.status === "PAID") totalReimbursed += sum;
				if (r.status === "PENDING_APPROVAL" || r.status === "ACCEPTED") {
					totalPending += sum;
				}
				if (r.status === "REJECTED") totalRejected += sum;

				const ccKey = `${r.costUnit.tag} · ${r.costUnit.title}`;
				byCostCenter[ccKey] = (byCostCenter[ccKey] ?? 0) + sum;

				for (const e of r.expenses) {
					byType[e.type] = (byType[e.type] ?? 0) + Number(e.amount);
				}
			}

			return {
				content: [
					{
						type: "text",
						text: JSON.stringify(
							{
								organization: auth.organizationName,
								currency: "INR (₹)",
								overview: {
									totalSubmitted: formatInr(totalSubmitted),
									totalReimbursed: formatInr(totalReimbursed),
									totalPending: formatInr(totalPending),
									totalRejected: formatInr(totalRejected),
								},
								byCostCenter: Object.entries(byCostCenter).map(
									([costCenter, amount]) => ({
										costCenter,
										amountInr: amount,
										formatted: formatInr(amount),
									}),
								),
								byExpenseType: Object.entries(byType).map(([type, amount]) => ({
									type,
									amountInr: amount,
									formatted: formatInr(amount),
								})),
							},
							null,
							2,
						),
					},
				],
			};
		},
	);

	// ── 10. check_budget_status ─────────────────────────────────────────
	server.registerTool(
		"check_budget_status",
		{
			title: "Check Cost Center Budget & Org Policy",
			description:
				"Checks live Cost Center spend, remaining budget, and organization policy guardrails (receipt threshold, budget cap enforcement) before submitting an expense.",
			inputSchema: {
				costCenterId: z.string().optional(),
			},
		},
		async ({ costCenterId }) => {
			const settings = await db.settings.findUnique({
				where: { organizationId: auth.organizationId },
				select: {
					receiptRequiredAbove: true,
					enforceBudgetCap: true,
					preventSelfApproval: true,
				},
			});
			const costUnits = await db.costUnit.findMany({
				where: {
					organizationId: auth.organizationId,
					...(costCenterId ? { id: costCenterId } : {}),
				},
				select: { id: true, tag: true, title: true },
				orderBy: { tag: "asc" },
			});
			const statuses = await Promise.all(
				costUnits.map((cu) =>
					getCostUnitBudgetStatus(db, {
						costUnitId: cu.id,
						organizationId: auth.organizationId,
					}),
				),
			);

			return {
				content: [
					{
						type: "text",
						text: JSON.stringify(
							{
								organization: auth.organizationName,
								policies: {
									receiptRequiredAboveInr:
										settings?.receiptRequiredAbove != null
											? Number(settings.receiptRequiredAbove)
											: null,
									enforceBudgetCap: settings?.enforceBudgetCap ?? false,
									preventSelfApproval: settings?.preventSelfApproval ?? true,
								},
								costCenters: statuses.filter(Boolean),
							},
							null,
							2,
						),
					},
				],
			};
		},
	);

	// ── 11. audit_pending_claims ────────────────────────────────────────
	server.registerTool(
		"audit_pending_claims",
		{
			title: "Audit Pending Expense Claims",
			description:
				"Scans all PENDING_APPROVAL claims in the workspace for duplicate amounts/files, missing receipt attachments above policy threshold, and 15-character Indian GSTIN checksum validity.",
			inputSchema: {},
		},
		async () => {
			const settings = await db.settings.findUnique({
				where: { organizationId: auth.organizationId },
				select: { receiptRequiredAbove: true },
			});
			const receiptThreshold =
				settings?.receiptRequiredAbove != null
					? Number(settings.receiptRequiredAbove)
					: null;

			const pending = await db.report.findMany({
				where: {
					organizationId: auth.organizationId,
					status: "PENDING_APPROVAL",
				},
				include: {
					owner: { select: { name: true, email: true } },
					costUnit: { select: { tag: true, title: true } },
					expenses: { include: { attachments: true } },
				},
				orderBy: { createdAt: "desc" },
				take: 25,
			});

			const findings = await Promise.all(
				pending.map(async (report) => {
					const total = report.expenses.reduce((s, e) => s + Number(e.amount), 0);
					const duplicates = await findPotentialDuplicateReports(db, {
						organizationId: auth.organizationId,
						reportId: report.id,
						expenses: report.expenses,
					});
					const gstins = extractGstinsFromTexts([
						report.title,
						report.description,
						...report.expenses.map((e) => e.description),
					]);
					const missingReceipts =
						receiptThreshold != null
							? report.expenses.filter(
									(e) =>
										e.type === "RECEIPT" &&
										Number(e.amount) >= receiptThreshold &&
										e.attachments.length === 0,
								).length
							: 0;

					return {
						reportId: report.id,
						tag: report.tag,
						title: report.title,
						owner: report.owner.name,
						costCenter: `${report.costUnit.tag} · ${report.costUnit.title}`,
						totalFormatted: formatInr(total),
						duplicateMatches: duplicates,
						gstins,
						missingReceiptsCount: missingReceipts,
					};
				}),
			);

			return {
				content: [
					{
						type: "text",
						text: JSON.stringify(
							{
								organization: auth.organizationName,
								pendingCount: findings.length,
								findings,
							},
							null,
							2,
						),
					},
				],
			};
		},
	);

	// ── 12. request_pre_spend ───────────────────────────────────────────
	server.registerTool(
		"request_pre_spend",
		{
			title: "Request Pre-Spend / Travel Approval",
			description:
				"Submits a pre-spend or travel budget approval request before incurring an expense.",
			inputSchema: {
				title: z.string().min(2).max(120),
				estimatedAmount: z.number().positive(),
				currency: z.string().length(3).optional(),
				costCenterTag: z.string().optional(),
				purpose: z.string().max(500).optional(),
			},
		},
		async ({ title, estimatedAmount, currency, costCenterTag, purpose }) => {
			const costCenter = costCenterTag
				? await db.costUnit.findFirst({
						where: {
							organizationId: auth.organizationId,
							tag: costCenterTag,
						},
						select: { id: true, tag: true, title: true },
					})
				: null;

			const created = await db.preSpendRequest.create({
				data: {
					organizationId: auth.organizationId,
					requesterId: auth.userId,
					costCenterId: costCenter?.id ?? null,
					title,
					purpose: purpose ?? null,
					estimatedAmount,
					currency: (currency ?? "INR").toUpperCase(),
				},
			});

			return {
				content: [
					{
						type: "text",
						text: JSON.stringify(
							{
								preSpendId: created.id,
								status: created.status,
								title: created.title,
								estimatedAmount: Number(created.estimatedAmount),
								currency: created.currency,
								costCenter: costCenter
									? `${costCenter.tag} · ${costCenter.title}`
									: null,
							},
							null,
							2,
						),
					},
				],
			};
		},
	);

	// ── 13. review_pre_spend ────────────────────────────────────────────
	server.registerTool(
		"review_pre_spend",
		{
			title: "Review Pre-Spend Request (Admin)",
			description:
				"Approve or reject a PENDING pre-spend budget request (requires owner/admin role).",
			inputSchema: {
				preSpendId: z.string(),
				decision: z.enum(["APPROVED", "REJECTED"]),
				reviewNote: z.string().max(300).optional(),
			},
		},
		async ({ preSpendId, decision, reviewNote }) => {
			if (auth.orgRole !== "owner" && auth.orgRole !== "admin") {
				return {
					content: [
						{
							type: "text",
							text: JSON.stringify({ error: "Admin or owner role required." }),
						},
					],
				};
			}

			const updated = await db.preSpendRequest.updateMany({
				where: { id: preSpendId, organizationId: auth.organizationId },
				data: {
					status: decision,
					reviewedById: auth.userId,
					reviewedAt: new Date(),
					reviewNote: reviewNote ?? null,
				},
			});

			return {
				content: [
					{
						type: "text",
						text: JSON.stringify({
							updatedCount: updated.count,
							preSpendId,
							status: decision,
						}),
					},
				],
			};
		},
	);

	return server;
}
