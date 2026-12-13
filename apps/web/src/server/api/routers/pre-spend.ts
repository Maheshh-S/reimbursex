import { PreSpendStatus } from "@reimbursex/db";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
	createTRPCRouter,
	orgAdminProcedure,
	orgProcedure,
} from "@/server/api/trpc";
import { dispatchOrgEventWebhooks } from "@/server/modules/developer/webhook-dispatcher";

export const preSpendRouter = createTRPCRouter({
	list: orgProcedure.query(async ({ ctx }) => {
		const userId = ctx.session.user.id;
		const membership = await ctx.db.member.findFirst({
			where: { organizationId: ctx.organizationId, userId },
			select: { role: true },
		});
		const isAdmin = membership?.role === "owner" || membership?.role === "admin";
		const rows = await ctx.db.preSpendRequest.findMany({
			where: {
				organizationId: ctx.organizationId,
				...(isAdmin ? {} : { requesterId: userId }),
			},
			include: {
				requester: { select: { id: true, name: true, email: true } },
				costCenter: { select: { id: true, tag: true, title: true } },
				reviewedBy: { select: { id: true, name: true } },
			},
			orderBy: { createdAt: "desc" },
			take: 100,
		});
		return rows.map((r) => ({
			...r,
			estimatedAmount: Number(r.estimatedAmount),
		}));
	}),

	create: orgProcedure
		.input(
			z.object({
				title: z.string().trim().min(2).max(120),
				purpose: z.string().trim().max(500).optional(),
				estimatedAmount: z.number().positive().max(10_000_000),
				currency: z.string().trim().length(3).default("INR"),
				costCenterId: z.string().optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const created = await ctx.db.preSpendRequest.create({
				data: {
					organizationId: ctx.organizationId,
					requesterId: ctx.session.user.id,
					costCenterId: input.costCenterId ?? null,
					title: input.title,
					purpose: input.purpose ?? null,
					estimatedAmount: input.estimatedAmount,
					currency: input.currency.toUpperCase(),
				},
			});
			void dispatchOrgEventWebhooks(ctx.db, {
				organizationId: ctx.organizationId,
				event: "prespend.created",
				data: {
					id: created.id,
					title: created.title,
					estimatedAmount: Number(created.estimatedAmount),
					currency: created.currency,
				},
			});
			return { ...created, estimatedAmount: Number(created.estimatedAmount) };
		}),

	review: orgAdminProcedure
		.input(
			z.object({
				id: z.string(),
				decision: z.enum(["APPROVED", "REJECTED"]),
				reviewNote: z.string().trim().max(300).optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const existing = await ctx.db.preSpendRequest.findFirst({
				where: { id: input.id, organizationId: ctx.organizationId },
			});
			if (!existing) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Pre-spend request not found.",
				});
			}
			const updated = await ctx.db.preSpendRequest.update({
				where: { id: existing.id },
				data: {
					status:
						input.decision === "APPROVED"
							? PreSpendStatus.APPROVED
							: PreSpendStatus.REJECTED,
					reviewedById: ctx.session.user.id,
					reviewedAt: new Date(),
					reviewNote: input.reviewNote ?? null,
				},
			});
			if (input.decision === "APPROVED") {
				void dispatchOrgEventWebhooks(ctx.db, {
					organizationId: ctx.organizationId,
					event: "prespend.approved",
					data: {
						id: updated.id,
						title: updated.title,
						estimatedAmount: Number(updated.estimatedAmount),
						currency: updated.currency,
					},
				});
			}
			return { ...updated, estimatedAmount: Number(updated.estimatedAmount) };
		}),

	convertToReport: orgProcedure
		.input(z.object({ id: z.string() }))
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			const req = await ctx.db.preSpendRequest.findFirst({
				where: {
					id: input.id,
					organizationId: ctx.organizationId,
					requesterId: userId,
				},
			});
			if (!req) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Request not found.",
				});
			}
			if (req.status !== PreSpendStatus.APPROVED) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Only APPROVED pre-spend requests can be converted.",
				});
			}
			const costCenter = req.costCenterId
				? await ctx.db.costUnit.findFirst({
						where: { id: req.costCenterId, organizationId: ctx.organizationId },
					})
				: await ctx.db.costUnit.findFirst({
						where: { organizationId: ctx.organizationId, status: "ACTIVE" },
					});
			if (!costCenter) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Create an active Cost Center before converting.",
				});
			}

			const banking = await ctx.db.bankingDetails.findFirst({
				where: { userId },
			});

			const reportId = await ctx.db.$transaction(async (tx) => {
				const org = await tx.organization.update({
					where: { id: ctx.organizationId },
					data: { reportCounter: { increment: 1 } },
					select: { reportCounter: true },
				});
				const report = await tx.report.create({
					data: {
						tag: org.reportCounter,
						title: req.title,
						description:
							req.purpose ??
							`Converted from pre-spend (${req.currency} ${Number(req.estimatedAmount).toLocaleString()})`,
						organizationId: ctx.organizationId,
						ownerId: userId,
						costUnitId: costCenter.id,
						bankingDetailsId: banking?.id ?? null,
					},
				});
				await tx.preSpendRequest.update({
					where: { id: req.id },
					data: {
						status: PreSpendStatus.CONVERTED,
						convertedReportId: report.id,
					},
				});
				return report.id;
			});

			return { reportId };
		}),
});
