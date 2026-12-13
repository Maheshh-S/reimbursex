import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/server/db";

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
			{ error: "Missing or invalid Bearer rx_live_ API key" },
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
			{ error: "API key invalid or revoked" },
			{ status: 401 },
		);
	}

	void db.orgApiKey
		.update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } })
		.catch(() => undefined);

	const { searchParams } = new URL(req.url);
	const statusParam = searchParams.get("status");
	const limit = Math.min(Number(searchParams.get("limit") ?? 50) || 50, 100);

	const reports = await db.report.findMany({
		where: {
			organizationId: apiKey.organizationId,
			...(statusParam ? { status: statusParam as never } : {}),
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
