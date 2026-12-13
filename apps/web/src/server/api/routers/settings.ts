import { z } from "zod";
import {
	updateMealAllowancesSchema,
	updateTravelAllowancesSchema,
} from "@/lib/validators";
import {
	createTRPCRouter,
	orgAdminProcedure,
	orgProcedure,
} from "@/server/api/trpc";
import { dispatchOrgWebhook } from "@/server/modules/report/report-guards";
import {
	settingsService,
	toSettingsServiceContext,
	updateSettingsSchema,
} from "@/server/modules/settings";

export const settingsRouter = createTRPCRouter({
	get: orgProcedure.query(({ ctx }) =>
		settingsService.get(toSettingsServiceContext(ctx)),
	),

	update: orgAdminProcedure
		.input(updateSettingsSchema)
		.mutation(({ ctx, input }) =>
			settingsService.update(toSettingsServiceContext(ctx), input),
		),

	updateMealAllowances: orgAdminProcedure
		.input(updateMealAllowancesSchema)
		.mutation(({ ctx, input }) =>
			settingsService.updateMealAllowances(toSettingsServiceContext(ctx), input),
		),

	updateTravelAllowances: orgAdminProcedure
		.input(updateTravelAllowancesSchema)
		.mutation(({ ctx, input }) =>
			settingsService.updateTravelAllowances(toSettingsServiceContext(ctx), input),
		),

	getWebhook: orgAdminProcedure.query(async ({ ctx }) => {
		const row = await ctx.db.settings.findUnique({
			where: { organizationId: ctx.organizationId },
			select: { webhookUrl: true },
		});
		return { webhookUrl: row?.webhookUrl ?? null };
	}),

	updateWebhook: orgAdminProcedure
		.input(
			z.object({
				webhookUrl: z.string().trim().url().nullable().or(z.literal("")),
			}),
		)
		.mutation(({ ctx, input }) =>
			ctx.db.settings.upsert({
				where: { organizationId: ctx.organizationId },
				update: { webhookUrl: input.webhookUrl || null },
				create: {
					organizationId: ctx.organizationId,
					webhookUrl: input.webhookUrl || null,
				},
				select: { webhookUrl: true },
			}),
		),

	testWebhook: orgAdminProcedure
		.input(z.object({ webhookUrl: z.string().trim().url() }))
		.mutation(async ({ input }) => {
			const ok = await dispatchOrgWebhook(input.webhookUrl, {
				title: "ReimburseX Test Notification",
				body:
					"Webhook connected! Status updates (Submitted, Accepted, Paid) will appear here.",
			});
			return { ok };
		}),

	getPolicies: orgProcedure.query(async ({ ctx }) => {
		const row = await ctx.db.settings.findUnique({
			where: { organizationId: ctx.organizationId },
			select: {
				receiptRequiredAbove: true,
				enforceBudgetCap: true,
				preventSelfApproval: true,
			},
		});
		return {
			receiptRequiredAbove:
				row?.receiptRequiredAbove != null ? Number(row.receiptRequiredAbove) : null,
			enforceBudgetCap: row?.enforceBudgetCap ?? false,
			preventSelfApproval: row?.preventSelfApproval ?? true,
		};
	}),

	updatePolicies: orgAdminProcedure
		.input(
			z.object({
				receiptRequiredAbove: z.number().min(0).max(1_000_000).nullable(),
				enforceBudgetCap: z.boolean(),
				preventSelfApproval: z.boolean(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const updated = await ctx.db.settings.upsert({
				where: { organizationId: ctx.organizationId },
				update: {
					receiptRequiredAbove: input.receiptRequiredAbove,
					enforceBudgetCap: input.enforceBudgetCap,
					preventSelfApproval: input.preventSelfApproval,
				},
				create: {
					organizationId: ctx.organizationId,
					receiptRequiredAbove: input.receiptRequiredAbove,
					enforceBudgetCap: input.enforceBudgetCap,
					preventSelfApproval: input.preventSelfApproval,
				},
				select: {
					receiptRequiredAbove: true,
					enforceBudgetCap: true,
					preventSelfApproval: true,
				},
			});
			return {
				receiptRequiredAbove:
					updated.receiptRequiredAbove != null
						? Number(updated.receiptRequiredAbove)
						: null,
				enforceBudgetCap: updated.enforceBudgetCap,
				preventSelfApproval: updated.preventSelfApproval,
			};
		}),
});
