import crypto from "node:crypto";
import { ReportStatus } from "@reimbursex/db";
import { NextResponse } from "next/server";
import { env } from "@/env";
import { db } from "@/server/db";
import { dispatchOrgEventWebhooks } from "@/server/modules/developer/webhook-dispatcher";

/**
 * Interactive ChatOps webhook endpoint for Slack / Discord / n8n approval buttons.
 * Verifies HMAC-SHA256 signature in `x-reimbursex-signature` using BETTER_AUTH_SECRET.
 */
export async function POST(req: Request) {
	const rawBody = await req.text();
	const signature = req.headers.get("x-reimbursex-signature") ?? "";
	const expected = crypto
		.createHmac("sha256", env.BETTER_AUTH_SECRET ?? "")
		.update(rawBody)
		.digest("hex");

	if (
		!signature ||
		signature.length !== expected.length ||
		!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
	) {
		return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
	}

	const payload = JSON.parse(rawBody) as {
		reportId: string;
		organizationId: string;
		actorId: string;
		action: "ACCEPT" | "REJECT";
	};

	const report = await db.report.findFirst({
		where: {
			id: payload.reportId,
			organizationId: payload.organizationId,
		},
		select: { id: true, tag: true, title: true, status: true },
	});
	if (!report) {
		return NextResponse.json({ error: "Report not found" }, { status: 404 });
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
