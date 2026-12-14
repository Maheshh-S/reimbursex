"use client";

import { useLocale } from "next-intl";
import type React from "react";
import { createContext, useCallback, useContext, useMemo } from "react";
import { formatMoney } from "@/lib/currency";
import { api } from "@/trpc/react";

interface CurrencyContextValue {
	preferredCurrency: string;
	rates: Record<string, number>;
	convertFrom: (amount: number, sourceCurrency?: string) => number;
	formatConverted: (amount: number, sourceCurrency?: string) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
	const locale = useLocale();
	const displayQuery = api.preferences.getDisplay.useQuery(undefined, {
		retry: false,
		staleTime: 60_000,
	});
	const ratesQuery = api.fx.rates.useQuery(
		{ base: "INR" },
		{ staleTime: 30 * 60_000, refetchOnWindowFocus: false },
	);

	const preferredCurrency =
		displayQuery.data?.preferredCurrency?.toUpperCase() || "INR";
	const rates = ratesQuery.data?.rates ?? { INR: 1 };

	const convertFrom = useCallback(
		(amount: number, sourceCurrency = "INR") => {
			const src = sourceCurrency.trim().toUpperCase() || "INR";
			const dst = preferredCurrency;
			if (src === dst) return amount;
			const srcPerInr = rates[src];
			const dstPerInr = rates[dst];
			if (!srcPerInr || !dstPerInr) return amount;
			const amountInInr = src === "INR" ? amount : amount / srcPerInr;
			return Number((amountInInr * dstPerInr).toFixed(2));
		},
		[preferredCurrency, rates],
	);

	const formatConverted = useCallback(
		(amount: number, sourceCurrency = "INR") => {
			const converted = convertFrom(amount, sourceCurrency);
			return formatMoney(converted, preferredCurrency, locale);
		},
		[convertFrom, preferredCurrency, locale],
	);

	const value = useMemo(
		() => ({
			preferredCurrency,
			rates,
			convertFrom,
			formatConverted,
		}),
		[preferredCurrency, rates, convertFrom, formatConverted],
	);

	return (
		<CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
	);
}

export function useCurrency(): CurrencyContextValue {
	const ctx = useContext(CurrencyContext);
	const locale = useLocale();
	if (!ctx) {
		return {
			preferredCurrency: "INR",
			rates: { INR: 1 },
			convertFrom: (amt) => amt,
			formatConverted: (amt, src = "INR") => formatMoney(amt, src, locale),
		};
	}
	return ctx;
}
