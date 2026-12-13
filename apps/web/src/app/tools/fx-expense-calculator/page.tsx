"use client";

import { Badge, buttonVariants } from "@reimbursex/ui";
import { ArrowRightIcon, ArrowRightLeftIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { MarketingNavbar } from "@/components/marketing-landing";

const STATIC_RATES_USD: Record<string, number> = {
	USD: 1,
	INR: 85.4,
	EUR: 0.92,
	GBP: 0.79,
	AED: 3.67,
	SGD: 1.34,
	JPY: 152.5,
	AUD: 1.54,
	CAD: 1.41,
};

const CURRENCIES = Object.keys(STATIC_RATES_USD);

export default function FxExpenseCalculatorPage() {
	const [amount, setAmount] = useState("150");
	const [from, setFrom] = useState("USD");
	const [to, setTo] = useState("INR");

	const conversion = useMemo(() => {
		const num = Number.parseFloat(amount);
		if (!Number.isFinite(num) || num < 0) {
			return null;
		}
		const fromRate = STATIC_RATES_USD[from] ?? 1;
		const toRate = STATIC_RATES_USD[to] ?? 1;
		const rate = toRate / fromRate;
		return {
			rate,
			converted: num * rate,
		};
	}, [amount, from, to]);

	const schema = {
		"@context": "https://schema.org",
		"@type": "WebApplication",
		name: "Multi-Currency Expense & Per-Diem Calculator — ReimburseX",
		applicationCategory: "FinanceApplication",
		operatingSystem: "Web",
		url: "https://reimbursex.maheshs.tech/tools/fx-expense-calculator",
		offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
	};

	return (
		<div className="min-h-screen bg-background text-foreground">
			<script
				// biome-ignore lint/security/noDangerouslySetInnerHtml: static JSON-LD
				dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
				type="application/ld+json"
			/>
			<MarketingNavbar />
			<main className="mx-auto max-w-3xl px-6 py-16">
				<Badge variant="outline">Free Global Tool • 30+ FX Currencies in App</Badge>
				<h1 className="mt-4 font-bold text-3xl tracking-tight sm:text-4xl">
					Multi-Currency Expense &amp; Reimbursement Calculator
				</h1>
				<p className="mt-3 text-muted-foreground text-sm leading-relaxed sm:text-base">
					Estimate cross-border employee travel, SaaS, and meal reimbursements across
					INR, USD, EUR, GBP, AED, SGD, JPY, AUD, and CAD. Inside ReimburseX, live
					ECB rates are cached in Upstash Redis and locked per report at submission
					time.
				</p>

				<div className="mt-8 rounded-xl border bg-card p-6">
					<div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-end">
						<div>
							<label
								className="block font-medium text-muted-foreground text-xs"
								htmlFor="fx-amount"
							>
								Receipt Amount
							</label>
							<input
								className="mt-1.5 w-full rounded-lg border bg-background px-3 py-2 font-mono text-sm"
								id="fx-amount"
								min="0"
								onChange={(e) => setAmount(e.target.value)}
								step="0.01"
								type="number"
								value={amount}
							/>
						</div>
						<div>
							<label
								className="block font-medium text-muted-foreground text-xs"
								htmlFor="fx-from"
							>
								From
							</label>
							<select
								className="mt-1.5 rounded-lg border bg-background px-3 py-2 text-sm"
								id="fx-from"
								onChange={(e) => setFrom(e.target.value)}
								value={from}
							>
								{CURRENCIES.map((c) => (
									<option key={c} value={c}>
										{c}
									</option>
								))}
							</select>
						</div>
						<div className="flex justify-center pb-1">
							<button
								aria-label="Swap currencies"
								className="rounded-lg border p-2 hover:bg-muted"
								onClick={() => {
									setFrom(to);
									setTo(from);
								}}
								type="button"
							>
								<ArrowRightLeftIcon className="size-4" />
							</button>
						</div>
						<div>
							<label
								className="block font-medium text-muted-foreground text-xs"
								htmlFor="fx-to"
							>
								Workspace Base
							</label>
							<select
								className="mt-1.5 rounded-lg border bg-background px-3 py-2 text-sm"
								id="fx-to"
								onChange={(e) => setTo(e.target.value)}
								value={to}
							>
								{CURRENCIES.map((c) => (
									<option key={c} value={c}>
										{c}
									</option>
								))}
							</select>
						</div>
						<div className="rounded-lg border bg-muted/30 px-4 py-2 text-right">
							<div className="text-muted-foreground text-xs">Converted Ledger</div>
							<div className="font-bold font-mono text-lg">
								{conversion
									? `${to} ${conversion.converted.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
									: "—"}
							</div>
						</div>
					</div>
					{conversion ? (
						<p className="mt-3 text-muted-foreground text-xs">
							Reference rate: 1 {from} = {conversion.rate.toFixed(4)} {to} (indicative;
							live ECB/FX rates used inside workspaces).
						</p>
					) : null}
				</div>

				<div className="mt-10 rounded-xl border bg-muted/20 p-6">
					<h2 className="font-semibold text-base">
						Submit foreign-currency receipts straight from Claude
					</h2>
					<p className="mt-1 text-muted-foreground text-sm">
						ReimburseX locks both the original receipt currency and your workspace
						base ledger amount automatically.
					</p>
					<div className="mt-4 flex flex-wrap gap-3">
						<Link className={buttonVariants()} href="/auth">
							Start Free Workspace
							<ArrowRightIcon className="size-4" />
						</Link>
						<Link
							className={buttonVariants({ variant: "outline" })}
							href="/tools/gstin-validator"
						>
							Try GSTIN Validator
						</Link>
					</div>
				</div>
			</main>
		</div>
	);
}
