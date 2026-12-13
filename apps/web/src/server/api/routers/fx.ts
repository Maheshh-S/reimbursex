import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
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
});
