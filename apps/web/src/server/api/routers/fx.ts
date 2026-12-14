import { z } from "zod";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import {
	createTRPCRouter,
	protectedProcedure,
	publicProcedure,
} from "@/server/api/trpc";
import { convertAmount, getExchangeRate } from "@/server/modules/fx/fx.service";

export const fxRouter = createTRPCRouter({
	quote: protectedProcedure
		.input(
			z.object({
				from: z.string().trim().toUpperCase().length(3),
				to: z.string().trim().toUpperCase().length(3),
				amount: z.number().nonnegative().optional(),
			}),
		)
		.query(async ({ input }) => {
			const quote = await getExchangeRate(input.from, input.to);
			return {
				...quote,
				convertedAmount:
					input.amount != null ? convertAmount(input.amount, quote.rate) : undefined,
			};
		}),

	rates: publicProcedure
		.input(
			z
				.object({
					base: z.string().trim().toUpperCase().length(3).default("INR"),
				})
				.optional(),
		)
		.query(async ({ input }) => {
			const base = input?.base ?? "INR";
			const entries = await Promise.all(
				SUPPORTED_CURRENCIES.map(async (cur) => {
					const q = await getExchangeRate(base, cur.code);
					return [cur.code, q.rate] as const;
				}),
			);
			return {
				base,
				rates: Object.fromEntries(entries) as Record<string, number>,
			};
		}),
});
