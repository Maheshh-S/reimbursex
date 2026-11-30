import de from "../messages/de.json";
import en from "../messages/en.json";

export const locales = ["en", "de"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

const messagesByFileLocale = { en, de };

export type Messages = typeof en;

export function getMessages(locale: Locale): Messages {
	return (
		(messagesByFileLocale as Record<string, Messages>)[locale] ??
		messagesByFileLocale.en
	);
}
