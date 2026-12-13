import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { env } from "@/env";
import { createReportSchema } from "@/lib/validators";
import {
	createTRPCRouter,
	orgAdminProcedure,
	orgProcedure,
} from "@/server/api/trpc";
import { dispatchOrgEventWebhooks } from "@/server/modules/developer/webhook-dispatcher";
import {
	registerReportEmailSubscribers,
	reportIdInputSchema,
	reportListInputSchema,
	reportProcedure,
	reportService,
	toReportDetailDTO,
	toReportServiceContext,
	transitionReportSchema,
	updateReportSchema,
} from "@/server/modules/report";
import {
	dispatchOrgWebhook,
	extractGstinsFromTexts,
	findPotentialDuplicateReports,
	getCostUnitBudgetStatus,
} from "@/server/modules/report/report-guards";
import { createReportShareToken } from "@/server/modules/report/share-token";

// Wire the email side-effects to the report event bus when the router loads.
registerReportEmailSubscribers();

export const reportRouter = createTRPCRouter({
	list: orgProcedure
		.input(reportListInputSchema)
		.query(({ ctx, input }) =>
			reportService.list(toReportServiceContext(ctx), input),
		),

	review: orgAdminProcedure
		.input(reportIdInputSchema)
		.query(({ ctx, input }) =>
			reportService.review(toReportServiceContext(ctx), input),
		),

	byId: reportProcedure("read").query(({ ctx }) =>
		toReportDetailDTO(ctx.report),
	),

	financialSummary: orgProcedure
		.input(reportIdInputSchema)
		.query(({ ctx, input }) =>
			reportService.financialSummary(toReportServiceContext(ctx), input),
		),

	create: orgProcedure
		.input(createReportSchema)
		.mutation(({ ctx, input }) =>
			reportService.create(toReportServiceContext(ctx), input),
		),

	update: reportProcedure("update")
		.input(updateReportSchema)
		.mutation(({ ctx, input }) =>
			reportService.update(toReportServiceContext(ctx), ctx.report, input),
		),

	delete: reportProcedure("delete").mutation(({ ctx }) =>
		reportService.remove(toReportServiceContext(ctx), ctx.report),
	),

	submit: reportProcedure("submit").mutation(async ({ ctx }) => {
		const res = await reportService.submit(
			toReportServiceContext(ctx),
			ctx.report,
		);
		void dispatchOrgEventWebhooks(ctx.db, {
			organizationId: ctx.organizationId,
			event: "report.submitted",
			data: {
				reportId: ctx.report.id,
				tag: ctx.report.tag,
				title: ctx.report.title,
			},
		});
		return res;
	}),

	transition: reportProcedure("transition")
		.input(transitionReportSchema)
		.mutation(async ({ ctx, input }) => {
			const updated = await reportService.transition(
				toReportServiceContext(ctx),
				ctx.report,
				input,
			);
			const eventMap = {
				ACCEPTED: "report.accepted",
				REJECTED: "report.rejected",
				PAID: "report.paid",
				PENDING_APPROVAL: "report.submitted",
			} as const;
			const webhookEvent = eventMap[input.status as keyof typeof eventMap];
			if (webhookEvent) {
				void dispatchOrgEventWebhooks(ctx.db, {
					organizationId: ctx.organizationId,
					event: webhookEvent,
					data: {
						reportId: ctx.report.id,
						tag: ctx.report.tag,
						title: ctx.report.title,
						status: input.status,
					},
				});
			}
			const orgSettings = await ctx.db.settings.findUnique({
				where: { organizationId: ctx.organizationId },
				select: { webhookUrl: true },
			});
			if (orgSettings?.webhookUrl) {
				void dispatchOrgWebhook(orgSettings.webhookUrl, {
					title: `Report #${ctx.report.tag} → ${input.status}`,
					body: `"${ctx.report.title}" was marked ${input.status}.`,
				});
			}
			return updated;
		}),

	insights: orgAdminProcedure
		.input(reportIdInputSchema)
		.query(async ({ ctx, input }) => {
			const report = await ctx.db.report.findFirst({
				where: { id: input.id, organizationId: ctx.organizationId },
				select: {
					id: true,
					title: true,
					description: true,
					costUnitId: true,
					payoutReference: true,
					expenses: {
						select: {
							description: true,
							amount: true,
							startDate: true,
							attachments: { select: { originalName: true } },
						},
					},
				},
			});
			if (!report) {
				throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
			}

			const [duplicates, budget] = await Promise.all([
				findPotentialDuplicateReports(ctx.db, {
					organizationId: ctx.organizationId,
					reportId: report.id,
					expenses: report.expenses,
				}),
				getCostUnitBudgetStatus(ctx.db, {
					organizationId: ctx.organizationId,
					costUnitId: report.costUnitId,
				}),
			]);

			const gstins = extractGstinsFromTexts([
				report.title,
				report.description,
				...report.expenses.map((e) => e.description),
			]);

			return {
				duplicates,
				gstins,
				budget,
				payoutReference: report.payoutReference,
			};
		}),

	setPayoutReference: orgAdminProcedure
		.input(
			z.object({
				id: z.string(),
				payoutReference: z.string().trim().max(120).nullable(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const existing = await ctx.db.report.findFirst({
				where: { id: input.id, organizationId: ctx.organizationId },
				select: { id: true },
			});
			if (!existing) {
				throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
			}
			return ctx.db.report.update({
				where: { id: existing.id },
				data: { payoutReference: input.payoutReference || null },
				select: { id: true, payoutReference: true },
			});
		}),

	simulateRazorpayPayout: reportProcedure("transition").mutation(
		async ({ ctx }) => {
			if (!env.DEMO_MODE) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Demo Razorpay simulation is disabled.",
				});
			}
			const payoutReference = `pout_rzp_test_${ctx.report.id.slice(0, 8)}`;
			const updated = await reportService.transition(
				toReportServiceContext(ctx),
				ctx.report,
				{ status: "PAID", notify: true },
			);
			await ctx.db.report.update({
				where: { id: ctx.report.id },
				data: { payoutReference },
			});

			const orgSettings = await ctx.db.settings.findUnique({
				where: { organizationId: ctx.organizationId },
				select: { webhookUrl: true },
			});
			if (orgSettings?.webhookUrl) {
				void dispatchOrgWebhook(orgSettings.webhookUrl, {
					title: `Report #${ctx.report.tag} Paid via Razorpay (Test)`,
					body: `"${ctx.report.title}" settled with reference \`${payoutReference}\`.`,
				});
			}

			return { ...updated, payoutReference };
		},
	),

	exportToPdf: reportProcedure("read").mutation(({ ctx }) =>
		reportService.exportToPdf(toReportServiceContext(ctx), ctx.report),
	),

	getShareLink: reportProcedure("read").query(({ ctx }) => {
		const token = createReportShareToken(ctx.report.id, ctx.organizationId);
		return { path: `/r/${token}` };
	}),

	bulkTransition: orgAdminProcedure
		.input(
			z.object({
				ids: z.array(z.string().min(1)).min(1).max(50),
				status: z.enum(["ACCEPTED", "PAID"]),
				payoutReference: z.string().trim().max(120).optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			let updatedCount = 0;
			let skippedCount = 0;
			const errors: string[] = [];

			for (const id of input.ids) {
				const report = await ctx.db.report.findFirst({
					where: { id, organizationId: ctx.organizationId },
					include: {
						owner: {
							select: {
								id: true,
								name: true,
								email: true,
								image: true,
								preferences: { select: { notifications: true } },
							},
						},
						costUnit: { select: { id: true, tag: true, title: true } },
						bankingDetails: true,
						bankingSnapshot: true,
					},
				});

				if (!report) {
					skippedCount++;
					continue;
				}

				try {
					await reportService.transition(toReportServiceContext(ctx), report, {
						status: input.status,
						notify: true,
					});
					if (input.status === "PAID" && input.payoutReference) {
						await ctx.db.report.update({
							where: { id: report.id },
							data: { payoutReference: input.payoutReference },
						});
					}
					updatedCount++;
				} catch (err) {
					skippedCount++;
					errors.push(
						`#${report.tag}: ${err instanceof Error ? err.message : "Failed"}`,
					);
				}
			}

			return { updatedCount, skippedCount, errors };
		}),
});
