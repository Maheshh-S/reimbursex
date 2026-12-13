import crypto from "node:crypto";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createTRPCRouter, orgAdminProcedure } from "@/server/api/trpc";
import { isSafeExternalUrl } from "@/server/shared/url-safety";

export const developerRouter = createTRPCRouter({
	listApiKeys: orgAdminProcedure.query(({ ctx }) =>
		ctx.db.orgApiKey.findMany({
			where: { organizationId: ctx.organizationId },
			select: {
				id: true,
				name: true,
				keyPrefix: true,
				lastUsedAt: true,
				revokedAt: true,
				createdAt: true,
			},
			orderBy: { createdAt: "desc" },
		}),
	),

	createApiKey: orgAdminProcedure
		.input(z.object({ name: z.string().trim().min(2).max(60) }))
		.mutation(async ({ ctx, input }) => {
			const rawSecret = `rx_live_${crypto.randomBytes(24).toString("hex")}`;
			const keyPrefix = rawSecret.slice(0, 16);
			const keyHash = crypto.createHash("sha256").update(rawSecret).digest("hex");

			const created = await ctx.db.orgApiKey.create({
				data: {
					organizationId: ctx.organizationId,
					name: input.name,
					keyPrefix,
					keyHash,
					createdById: ctx.session.user.id,
				},
				select: { id: true, name: true, keyPrefix: true, createdAt: true },
			});

			return { ...created, rawKey: rawSecret };
		}),

	revokeApiKey: orgAdminProcedure
		.input(z.object({ id: z.string() }))
		.mutation(({ ctx, input }) =>
			ctx.db.orgApiKey.updateMany({
				where: { id: input.id, organizationId: ctx.organizationId },
				data: { revokedAt: new Date() },
			}),
		),

	listWebhooks: orgAdminProcedure.query(({ ctx }) =>
		ctx.db.orgWebhookEndpoint.findMany({
			where: { organizationId: ctx.organizationId },
			select: {
				id: true,
				url: true,
				events: true,
				active: true,
				lastStatus: true,
				lastDeliveredAt: true,
				createdAt: true,
			},
			orderBy: { createdAt: "desc" },
		}),
	),

	createWebhook: orgAdminProcedure
		.input(
			z.object({
				url: z.string().trim().url(),
				events: z
					.array(
						z.enum([
							"report.submitted",
							"report.accepted",
							"report.rejected",
							"report.paid",
							"prespend.created",
							"prespend.approved",
						]),
					)
					.min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const check = isSafeExternalUrl(input.url);
			if (!check.ok) {
				throw new TRPCError({ code: "BAD_REQUEST", message: check.reason });
			}
			const secret = `whsec_${crypto.randomBytes(24).toString("hex")}`;
			const created = await ctx.db.orgWebhookEndpoint.create({
				data: {
					organizationId: ctx.organizationId,
					url: input.url,
					secret,
					events: input.events,
				},
			});
			return { ...created, secret };
		}),

	toggleWebhook: orgAdminProcedure
		.input(z.object({ id: z.string(), active: z.boolean() }))
		.mutation(({ ctx, input }) =>
			ctx.db.orgWebhookEndpoint.updateMany({
				where: { id: input.id, organizationId: ctx.organizationId },
				data: { active: input.active },
			}),
		),

	deleteWebhook: orgAdminProcedure
		.input(z.object({ id: z.string() }))
		.mutation(({ ctx, input }) =>
			ctx.db.orgWebhookEndpoint.deleteMany({
				where: { id: input.id, organizationId: ctx.organizationId },
			}),
		),
});
