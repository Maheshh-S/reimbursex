import ar from "../messages/ar.json";
import de from "../messages/de.json";
import en from "../messages/en.json";
import es from "../messages/es.json";
import fr from "../messages/fr.json";
import hi from "../messages/hi.json";
import ja from "../messages/ja.json";

export const locales = ["en", "hi", "de", "es", "fr", "ja", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export function isRtlLocale(locale: string): boolean {
	return locale === "ar";
}

const messagesByFileLocale = { en, hi, de, es, fr, ja, ar };

export type Messages = typeof en;

export function getMessages(locale: Locale): Messages {
	return (
		(messagesByFileLocale as Record<string, Messages>)[locale] ??
		messagesByFileLocale.en
	);
}
