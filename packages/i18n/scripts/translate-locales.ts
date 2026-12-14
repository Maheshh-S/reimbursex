import fs from "node:fs";
import path from "node:path";

const MESSAGES_DIR = path.resolve(import.meta.dirname, "../messages");
const TARGET_LOCALES = ["hi", "de", "es", "fr", "ja", "ar"] as const;

type JsonValue = string | { [key: string]: JsonValue };

function collectStrings(obj: JsonValue, out: Set<string>) {
	if (typeof obj === "string") {
		out.add(obj);
		return;
	}
	for (const val of Object.values(obj)) {
		collectStrings(val, out);
	}
}

function maskPlaceholders(text: string): { masked: string; tokens: string[] } {
	const tokens: string[] = [];
	const masked = text.replace(/\{[^}]+\}/g, (match) => {
		const idx = tokens.length;
		tokens.push(match);
		return `[[${idx}]]`;
	});
	return { masked, tokens };
}

function unmaskPlaceholders(text: string, tokens: string[]): string {
	return text.replace(/\[\[\s*(\d+)\s*\]\]/g, (_, idxStr) => {
		const idx = Number(idxStr);
		return tokens[idx] ?? "";
	});
}

async function translateText(
	text: string,
	targetLang: string,
): Promise<string> {
	if (!text.trim() || text === "ReimburseX") return text;
	// Preserve complex ICU plural blocks verbatim if nested braces exist
	if (text.includes(", plural,") || text.includes(", select,")) {
		return text;
	}

	const { masked, tokens } = maskPlaceholders(text);
	const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
		targetLang,
	)}&dt=t&q=${encodeURIComponent(masked)}`;

	for (let attempt = 0; attempt < 3; attempt++) {
		try {
			const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
			if (!res.ok) continue;
			const data = (await res.json()) as unknown[];
			const segments = data[0];
			if (!Array.isArray(segments)) continue;
			const translated = segments
				.map((seg) => (Array.isArray(seg) ? String(seg[0] ?? "") : ""))
				.join("");
			if (translated) {
				return unmaskPlaceholders(translated, tokens);
			}
		} catch {
			// Retry
		}
	}
	return text;
}

function applyTranslations(
	obj: JsonValue,
	dict: Map<string, string>,
): JsonValue {
	if (typeof obj === "string") {
		return dict.get(obj) ?? obj;
	}
	const res: Record<string, JsonValue> = {};
	for (const [k, v] of Object.entries(obj)) {
		res[k] = applyTranslations(v, dict);
	}
	return res;
}

async function main() {
	const enPath = path.join(MESSAGES_DIR, "en.json");
	const enData = JSON.parse(fs.readFileSync(enPath, "utf8")) as JsonValue;

	const uniqueSet = new Set<string>();
	collectStrings(enData, uniqueSet);
	const uniqueStrings = Array.from(uniqueSet);
	console.log(`Found ${uniqueStrings.length} unique strings in en.json`);

	for (const locale of TARGET_LOCALES) {
		const dict = new Map<string, string>();
		const CONCURRENCY = 20;
		for (let i = 0; i < uniqueStrings.length; i += CONCURRENCY) {
			const batch = uniqueStrings.slice(i, i + CONCURRENCY);
			const results = await Promise.all(
				batch.map(async (s) => [s, await translateText(s, locale)] as const),
			);
			for (const [orig, tr] of results) {
				dict.set(orig, tr);
			}
		}
		const translatedJson = applyTranslations(enData, dict);
		const outPath = path.join(MESSAGES_DIR, `${locale}.json`);
		fs.writeFileSync(
			outPath,
			`${JSON.stringify(translatedJson, null, "\t")}\n`,
			"utf8",
		);
		console.log(`Wrote ${locale}.json (${dict.size} strings)`);
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
