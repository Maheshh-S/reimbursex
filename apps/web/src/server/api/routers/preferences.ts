import { locales } from "@reimbursex/i18n";
import { z } from "zod";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { updatePreferencesServerSchema } from "@/lib/validators";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import {
	preferencesService,
	toPreferencesServiceContext,
} from "@/server/modules/preferences";

const currencyCodes = SUPPORTED_CURRENCIES.map((c) => c.code) as [
	string,
	...string[],
];

export const preferencesRouter = createTRPCRouter({
	get: protectedProcedure.query(({ ctx }) =>
		preferencesService.get(toPreferencesServiceContext(ctx)),
	),

	update: protectedProcedure
		.input(updatePreferencesServerSchema)
		.mutation(({ ctx, input }) =>
			preferencesService.update(toPreferencesServiceContext(ctx), input),
		),

	getDisplay: protectedProcedure.query(async ({ ctx }) => {
		const row = await ctx.db.preferences.findUnique({
			where: { userId: ctx.session.user.id },
			select: { locale: true, preferredCurrency: true },
		});
		return {
			locale: row?.locale ?? "en",
			preferredCurrency: row?.preferredCurrency ?? "INR",
		};
	}),

	updateDisplay: protectedProcedure
		.input(
			z.object({
				locale: z.enum(locales).optional(),
				preferredCurrency: z.enum(currencyCodes).optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const updated = await ctx.db.preferences.upsert({
				where: { userId: ctx.session.user.id },
				update: {
					...(input.locale !== undefined && { locale: input.locale }),
					...(input.preferredCurrency !== undefined && {
						preferredCurrency: input.preferredCurrency,
					}),
				},
				create: {
					userId: ctx.session.user.id,
					locale: input.locale ?? "en",
					preferredCurrency: input.preferredCurrency ?? "INR",
				},
				select: { locale: true, preferredCurrency: true },
			});
			return updated;
		}),
});
