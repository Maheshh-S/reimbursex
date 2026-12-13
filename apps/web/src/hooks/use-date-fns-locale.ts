import type { Locale } from "@reimbursex/i18n";
import type { Locale as DateFnsLocale } from "date-fns";
import { ar, de, enIN, es, fr, hi, ja } from "date-fns/locale";
import { useLocale } from "next-intl";

const dateFnsLocales: Record<Locale, DateFnsLocale> = {
	en: enIN,
	hi,
	de,
	es,
	fr,
	ja,
	ar,
};

/** Maps the active next-intl locale to its date-fns locale object. */
export function useDateFnsLocale(): DateFnsLocale {
	const locale = useLocale();
	return locale in dateFnsLocales ? dateFnsLocales[locale as Locale] : enIN;
}
