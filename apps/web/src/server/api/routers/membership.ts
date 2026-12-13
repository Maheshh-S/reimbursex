import { TRPCError } from "@trpc/server";
import { createTRPCRouter, orgAdminProcedure } from "@/server/api/trpc";
import {
	membershipListInputSchema,
	membershipProcedure,
	membershipService,
	setMemberRoleSchema,
	toMembershipServiceContext,
} from "@/server/modules/membership";

export const membershipRouter = createTRPCRouter({
	list: orgAdminProcedure
		.input(membershipListInputSchema)
		.query(({ ctx, input }) =>
			membershipService.list(toMembershipServiceContext(ctx), input),
		),

	byId: membershipProcedure.query(({ ctx }) => ctx.membership),

	setRole: membershipProcedure
		.input(setMemberRoleSchema)
		.mutation(({ ctx, input }) =>
			membershipService.setRole(
				toMembershipServiceContext(ctx),
				ctx.membership,
				input,
			),
		),

	remove: membershipProcedure.mutation(async ({ ctx }) => {
		const target = ctx.membership;
		if (target.user.id === ctx.session.user.id) {
			throw new TRPCError({
				code: "BAD_REQUEST",
				message: "You cannot remove yourself from the organization.",
			});
		}
		if (target.role === "owner") {
			throw new TRPCError({
				code: "FORBIDDEN",
				message: "Organization owners cannot be removed.",
			});
		}

		await ctx.db.$transaction([
			ctx.db.member.delete({ where: { id: target.id } }),
			ctx.db.auditEvent.create({
				data: {
					organizationId: ctx.organizationId,
					actorId: ctx.session.user.id,
					entityType: "member",
					entityId: target.id,
					action: "member.removed",
					diff: {
						removedUserId: target.user.id,
						removedRole: target.role,
					},
				},
			}),
		]);

		return { removedId: target.id };
	}),
});
