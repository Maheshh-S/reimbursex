"use client";

import { useLocale } from "next-intl";
import { useCurrency } from "@/components/currency-provider";
import { formatMoney } from "@/lib/currency";

interface CurrencyAmountProps {
	amount: number;
	baseCurrency?: string;
	originalAmount?: number | null;
	originalCurrency?: string | null;
	fxRate?: number | null;
	className?: string;
}

export function CurrencyAmount({
	amount,
	baseCurrency = "INR",
	originalAmount,
	originalCurrency,
	fxRate,
	className,
}: CurrencyAmountProps) {
	const locale = useLocale();
	const { preferredCurrency, formatConverted } = useCurrency();
	const showOriginal =
		originalCurrency &&
		originalAmount != null &&
		originalCurrency.toUpperCase() !== preferredCurrency.toUpperCase();

	return (
		<span className={className}>
			<span>{formatConverted(amount, baseCurrency)}</span>
			{showOriginal ? (
				<span className="ml-1.5 text-muted-foreground text-xs">
					({formatMoney(originalAmount, originalCurrency, locale)}
					{fxRate != null && fxRate !== 1 ? ` @ ${fxRate.toFixed(2)}` : ""})
				</span>
			) : null}
		</span>
	);
}
