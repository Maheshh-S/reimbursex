import crypto from "node:crypto";
import { ReportStatus } from "@reimbursex/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/env";
import { db } from "@/server/db";
import { dispatchOrgEventWebhooks } from "@/server/modules/developer/webhook-dispatcher";

const slackActionSchema = z.object({
	reportId: z.string().min(1),
	organizationId: z.string().min(1),
	actorId: z.string().min(1),
	action: z.enum(["ACCEPT", "REJECT"]),
});

/**
 * Interactive ChatOps webhook endpoint for Slack / Discord / n8n approval buttons.
 * Verifies 5-minute replay timestamp + HMAC-SHA256 signature, actor role, and org policies.
 */
export async function POST(req: Request) {
	const secret = env.BETTER_AUTH_SECRET;
	if (!secret) {
		return NextResponse.json(
			{ error: "Server signing secret not configured" },
			{ status: 503 },
		);
	}

	const rawBody = await req.text();
	const timestampHeader = req.headers.get("x-reimbursex-timestamp") ?? "";
	const signature = req.headers.get("x-reimbursex-signature") ?? "";

	const ts = Number(timestampHeader);
	const now = Math.floor(Date.now() / 1000);
	if (!Number.isFinite(ts) || Math.abs(now - ts) > 300) {
		return NextResponse.json(
			{ error: "Missing or expired signature timestamp" },
			{ status: 401 },
		);
	}

	const expected = crypto
		.createHmac("sha256", secret)
		.update(`${ts}.${rawBody}`)
		.digest("hex");

	if (
		!signature ||
		signature.length !== expected.length ||
		!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
	) {
		return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
	}

	const parsedJson = (() => {
		try {
			return JSON.parse(rawBody) as unknown;
		} catch {
			return null;
		}
	})();
	const parsed = slackActionSchema.safeParse(parsedJson);
	if (!parsed.success) {
		return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
	}
	const payload = parsed.data;

	const [actorMember, report, policy] = await Promise.all([
		db.member.findFirst({
			where: {
				organizationId: payload.organizationId,
				userId: payload.actorId,
				role: { in: ["owner", "admin"] },
			},
			select: { role: true },
		}),
		db.report.findFirst({
			where: {
				id: payload.reportId,
				organizationId: payload.organizationId,
			},
			select: {
				id: true,
				tag: true,
				title: true,
				status: true,
				ownerId: true,
				expenses: { select: { amount: true } },
			},
		}),
		db.settings.findUnique({
			where: { organizationId: payload.organizationId },
			select: { preventSelfApproval: true, multiLevelAbove: true },
		}),
	]);

	if (!actorMember) {
		return NextResponse.json(
			{ error: "Actor is not an organization admin or owner" },
			{ status: 403 },
		);
	}
	if (!report) {
		return NextResponse.json({ error: "Report not found" }, { status: 404 });
	}

	if (payload.action === "ACCEPT") {
		if (policy?.preventSelfApproval && report.ownerId === payload.actorId) {
			return NextResponse.json(
				{ error: "Self-approval is disabled for this organization" },
				{ status: 403 },
			);
		}
		if (policy?.multiLevelAbove != null) {
			const total = report.expenses.reduce((s, e) => s + Number(e.amount), 0);
			if (
				total >= Number(policy.multiLevelAbove) &&
				actorMember.role !== "owner"
			) {
				return NextResponse.json(
					{ error: "Multi-level policy requires Owner approval for this amount" },
					{ status: 403 },
				);
			}
		}
	}

	const nextStatus =
		payload.action === "ACCEPT" ? ReportStatus.ACCEPTED : ReportStatus.REJECTED;

	await db.$transaction([
		db.report.update({
			where: { id: report.id },
			data: { status: nextStatus },
		}),
		db.auditEvent.create({
			data: {
				organizationId: payload.organizationId,
				actorId: payload.actorId,
				entityType: "report",
				entityId: report.id,
				action: "report.chatops_transition",
				diff: { before: { status: report.status }, after: { status: nextStatus } },
			},
		}),
	]);

	void dispatchOrgEventWebhooks(db, {
		organizationId: payload.organizationId,
		event:
			nextStatus === ReportStatus.ACCEPTED ? "report.accepted" : "report.rejected",
		data: {
			reportId: report.id,
			tag: report.tag,
			title: report.title,
			status: nextStatus,
		},
	});

	return NextResponse.json({
		ok: true,
		reportId: report.id,
		status: nextStatus,
	});
}
