export const SUPPORTED_CURRENCIES = [
	{ code: "INR", symbol: "₹", name: "Indian Rupee" },
	{ code: "USD", symbol: "$", name: "US Dollar" },
	{ code: "EUR", symbol: "€", name: "Euro" },
	{ code: "GBP", symbol: "£", name: "British Pound" },
	{ code: "AED", symbol: "د.إ", name: "UAE Dirham" },
	{ code: "SGD", symbol: "S$", name: "Singapore Dollar" },
	{ code: "JPY", symbol: "¥", name: "Japanese Yen" },
	{ code: "AUD", symbol: "A$", name: "Australian Dollar" },
	{ code: "CAD", symbol: "C$", name: "Canadian Dollar" },
] as const;

export function formatMoney(
	amount: number,
	currency = "INR",
	locale = "en",
): string {
	const safeCurrency = currency.trim().toUpperCase() || "INR";
	const intlLocale =
		safeCurrency === "INR" && locale === "en" ? "en-IN" : locale;

	try {
		return new Intl.NumberFormat(intlLocale, {
			style: "currency",
			currency: safeCurrency,
			minimumFractionDigits: safeCurrency === "JPY" ? 0 : 2,
			maximumFractionDigits: safeCurrency === "JPY" ? 0 : 2,
		}).format(amount);
	} catch {
		return `${safeCurrency} ${amount.toFixed(2)}`;
	}
}
