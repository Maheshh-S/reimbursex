"use client";

import { GlobeIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { useState } from "react";

const LOCALE_LABELS: Record<string, string> = {
	en: "EN",
	hi: "HI",
	de: "DE",
	es: "ES",
	fr: "FR",
	ja: "JA",
	ar: "AR",
};

const LOCALE_NAMES: Record<string, string> = {
	en: "English",
	hi: "हिन्दी",
	de: "Deutsch",
	es: "Español",
	fr: "Français",
	ja: "日本語",
	ar: "العربية",
};

export function LocaleSwitcher({ className }: { className?: string }) {
	const locale = useLocale();
	const router = useRouter();
	const [saving, setSaving] = useState(false);

	async function handleChange(nextLocale: string) {
		if (nextLocale === locale || saving) return;
		setSaving(true);
		try {
			await fetch("/api/locale", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ locale: nextLocale }),
			});
			router.refresh();
		} finally {
			setSaving(false);
		}
	}

	return (
		<label
			className={`inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-xs ${className ?? ""}`}
			title="Switch language"
		>
			<GlobeIcon className="size-3.5 text-muted-foreground" />
			<select
				aria-label="Language"
				className="bg-transparent font-medium text-xs outline-none"
				disabled={saving}
				onChange={(e) => void handleChange(e.target.value)}
				value={locale}
			>
				{Object.entries(LOCALE_LABELS).map(([code, short]) => (
					<option key={code} value={code}>
						{short} · {LOCALE_NAMES[code]}
					</option>
				))}
			</select>
		</label>
	);
}
