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
