import crypto from "node:crypto";
import type { PrismaClient } from "@reimbursex/db";
import { isSafeExternalUrl } from "@/server/shared/url-safety";

export type WebhookEventName =
	| "report.submitted"
	| "report.accepted"
	| "report.rejected"
	| "report.paid"
	| "prespend.created"
	| "prespend.approved";

/**
 * Dispatches HMAC-SHA256 signed event payloads to all active OrgWebhookEndpoint
 * subscriptions matching the event name. Non-blocking; updates delivery status.
 */
export async function dispatchOrgEventWebhooks(
	db: PrismaClient,
	input: {
		organizationId: string;
		event: WebhookEventName;
		data: Record<string, unknown>;
	},
): Promise<void> {
	const endpoints = await db.orgWebhookEndpoint.findMany({
		where: {
			organizationId: input.organizationId,
			active: true,
			events: { has: input.event },
		},
		select: { id: true, url: true, secret: true },
	});

	if (endpoints.length === 0) return;

	const timestamp = Math.floor(Date.now() / 1000);
	const body = JSON.stringify({
		id: crypto.randomUUID(),
		event: input.event,
		timestamp,
		organizationId: input.organizationId,
		data: input.data,
	});

	await Promise.allSettled(
		endpoints.map(async (ep) => {
			if (!isSafeExternalUrl(ep.url).ok) return;
			const signature = crypto
				.createHmac("sha256", ep.secret)
				.update(`${timestamp}.${body}`)
				.digest("hex");

			let status = 0;
			try {
				const res = await fetch(ep.url, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						"X-ReimburseX-Event": input.event,
						"X-ReimburseX-Timestamp": String(timestamp),
						"X-ReimburseX-Signature": `sha256=${signature}`,
					},
					body,
					signal: AbortSignal.timeout(5000),
				});
				status = res.status;
			} catch {
				status = 0;
			}

			await db.orgWebhookEndpoint
				.update({
					where: { id: ep.id },
					data: {
						lastStatus: status,
						lastDeliveredAt: new Date(),
					},
				})
				.catch(() => undefined);
		}),
	);
}
