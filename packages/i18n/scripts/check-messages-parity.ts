import { readFileSync } from "node:fs";
import { join } from "node:path";

function collectKeys(value: unknown, prefix = ""): string[] {
	if (typeof value !== "object" || value === null) {
		return [prefix];
	}
	return Object.entries(value).flatMap(([key, child]) =>
		collectKeys(child, prefix ? `${prefix}.${key}` : key),
	);
}

const messagesDir = join(import.meta.dirname, "..", "messages");
const en = JSON.parse(readFileSync(join(messagesDir, "en.json"), "utf8"));
const enKeys = new Set(collectKeys(en));

const targetLocales = ["hi", "de", "es", "fr", "ja", "ar"];
let hasMismatch = false;

for (const loc of targetLocales) {
	const data = JSON.parse(
		readFileSync(join(messagesDir, `${loc}.json`), "utf8"),
	);
	const locKeys = new Set(collectKeys(data));
	const missing = [...enKeys].filter((k) => !locKeys.has(k));
	const extra = [...locKeys].filter((k) => !enKeys.has(k));

	if (missing.length > 0 || extra.length > 0) {
		hasMismatch = true;
		if (missing.length > 0) {
			console.error(`Keys in en.json missing in ${loc}.json:`, missing);
		}
		if (extra.length > 0) {
			console.error(`Extra keys in ${loc}.json missing in en.json:`, extra);
		}
	}
}

if (hasMismatch) {
	process.exit(1);
}

console.log(
	`messages parity ok (${enKeys.size} keys across ${targetLocales.length + 1} locales)`,
);
