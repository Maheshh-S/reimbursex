import crypto from "node:crypto";
import { ReportStatus } from "@reimbursex/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { checkMcpRateLimit } from "@/server/rate-limit";

const statusFilterSchema = z.nativeEnum(ReportStatus);

/**
 * Public REST API v1 — List organization expense reports for Zapier/n8n/Make/ERP sync.
 * Authenticate with `Authorization: Bearer rx_live_...`.
 */
export async function GET(req: Request) {
	const authHeader = req.headers.get("authorization") ?? "";
	const token = authHeader.startsWith("Bearer ")
		? authHeader.slice(7).trim()
		: "";
	if (!token.startsWith("rx_live_")) {
		return NextResponse.json(
			{
				error: {
					code: "UNAUTHORIZED",
					message: "Missing or invalid Bearer rx_live_ API key",
				},
			},
			{ status: 401 },
		);
	}

	const keyHash = crypto.createHash("sha256").update(token).digest("hex");
	const apiKey = await db.orgApiKey.findFirst({
		where: { keyHash, revokedAt: null },
		select: { id: true, organizationId: true },
	});
	if (!apiKey) {
		return NextResponse.json(
			{
				error: {
					code: "UNAUTHORIZED",
					message: "API key invalid or revoked",
				},
			},
			{ status: 401 },
		);
	}

	const rl = await checkMcpRateLimit(`api_v1:${apiKey.id}`);
	if (!rl.allowed) {
		return NextResponse.json(
			{
				error: {
					code: "RATE_LIMITED",
					message: "Rate limit exceeded (60 requests/min).",
				},
			},
			{
				status: 429,
				headers: {
					...(rl.limit !== undefined
						? { "X-RateLimit-Limit": String(rl.limit) }
						: {}),
					...(rl.remaining !== undefined
						? { "X-RateLimit-Remaining": String(rl.remaining) }
						: {}),
				},
			},
		);
	}

	void db.orgApiKey
		.update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } })
		.catch(() => undefined);

	const { searchParams } = new URL(req.url);
	const statusParam = searchParams.get("status");
	let validatedStatus: ReportStatus | undefined;
	if (statusParam) {
		const parsedStatus = statusFilterSchema.safeParse(statusParam);
		if (!parsedStatus.success) {
			return NextResponse.json(
				{
					error: {
						code: "BAD_REQUEST",
						message: `Invalid status "${statusParam}".`,
					},
				},
				{ status: 400 },
			);
		}
		validatedStatus = parsedStatus.data;
	}

	const limitRaw = Number(searchParams.get("limit") ?? 50);
	const limit = Number.isFinite(limitRaw)
		? Math.min(Math.max(Math.trunc(limitRaw), 1), 100)
		: 50;

	const reports = await db.report.findMany({
		where: {
			organizationId: apiKey.organizationId,
			...(validatedStatus ? { status: validatedStatus } : {}),
		},
		select: {
			id: true,
			tag: true,
			title: true,
			status: true,
			createdAt: true,
			paidAt: true,
			owner: { select: { name: true, email: true } },
			costUnit: { select: { tag: true, title: true } },
			expenses: {
				select: {
					amount: true,
					type: true,
					originalCurrency: true,
					originalAmount: true,
					fxRate: true,
				},
			},
		},
		orderBy: { createdAt: "desc" },
		take: limit,
	});

	return NextResponse.json({
		data: reports.map((r) => ({
			id: r.id,
			tag: r.tag,
			title: r.title,
			status: r.status,
			owner: r.owner,
			costCenter: r.costUnit,
			totalLedgerAmount: r.expenses.reduce((s, e) => s + Number(e.amount), 0),
			expenseCount: r.expenses.length,
			createdAt: r.createdAt,
			paidAt: r.paidAt,
		})),
	});
}
