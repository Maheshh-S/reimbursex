"use client";

import { Badge, buttonVariants } from "@reimbursex/ui";
import { ArrowRightIcon, CheckCircle2Icon, XCircleIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { MarketingNavbar } from "@/components/marketing-landing";

const STATE_CODES: Record<string, string> = {
	"01": "Jammu & Kashmir",
	"02": "Himachal Pradesh",
	"03": "Punjab",
	"04": "Chandigarh",
	"05": "Uttarakhand",
	"06": "Haryana",
	"07": "Delhi",
	"08": "Rajasthan",
	"09": "Uttar Pradesh",
	"10": "Bihar",
	"11": "Sikkim",
	"12": "Arunachal Pradesh",
	"13": "Nagaland",
	"14": "Manipur",
	"15": "Mizoram",
	"16": "Tripura",
	"17": "Meghalaya",
	"18": "Assam",
	"19": "West Bengal",
	"20": "Jharkhand",
	"21": "Odisha",
	"22": "Chhattisgarh",
	"23": "Madhya Pradesh",
	"24": "Gujarat",
	"26": "Dadra & Nagar Haveli and Daman & Diu",
	"27": "Maharashtra",
	"29": "Karnataka",
	"30": "Goa",
	"31": "Lakshadweep",
	"32": "Kerala",
	"33": "Tamil Nadu",
	"34": "Puducherry",
	"35": "Andaman & Nicobar Islands",
	"36": "Telangana",
	"37": "Andhra Pradesh",
	"38": "Ladakh",
	"97": "Other Territory",
};

const MOD36_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function validateGstin(raw: string) {
	const gstin = raw.trim().toUpperCase();
	if (!gstin) return null;

	const formatRegex =
		/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
	if (gstin.length !== 15 || !formatRegex.test(gstin)) {
		return {
			valid: false,
			gstin,
			reason:
				"Must be 15 alphanumeric characters matching Indian GSTIN structure (2-digit state + 10-char PAN + entity + Z + checksum).",
		};
	}

	const stateCode = gstin.slice(0, 2);
	const stateName = STATE_CODES[stateCode];
	if (!stateName) {
		return {
			valid: false,
			gstin,
			reason: `Unknown state code "${stateCode}".`,
		};
	}

	// Mod-36 checksum verification
	let sum = 0;
	for (let i = 0; i < 14; i++) {
		const codePoint = MOD36_CHARS.indexOf(gstin.charAt(i));
		const factor = i % 2 === 0 ? 1 : 2;
		const product = codePoint * factor;
		sum += Math.floor(product / 36) + (product % 36);
	}
	const expectedChar = MOD36_CHARS.charAt((36 - (sum % 36)) % 36);
	const checksumValid = gstin.charAt(14) === expectedChar;

	return {
		valid: checksumValid,
		gstin,
		stateCode,
		stateName,
		pan: gstin.slice(2, 12),
		entityNumber: gstin.charAt(12),
		checksumChar: gstin.charAt(14),
		expectedChar,
		reason: checksumValid
			? "Valid 15-character Indian GSTIN (Mod-36 checksum verified)."
			: `Checksum mismatch: expected "${expectedChar}" at position 15, got "${gstin.charAt(14)}".`,
	};
}

export default function GstinValidatorPage() {
	const [input, setInput] = useState("29AABCU9603R1ZM");
	const result = useMemo(() => validateGstin(input), [input]);

	const schema = {
		"@context": "https://schema.org",
		"@type": "WebApplication",
		name: "Free Indian GSTIN Mod-36 Validator — ReimburseX",
		applicationCategory: "FinanceApplication",
		operatingSystem: "Web",
		url: "https://reimbursex.maheshs.tech/tools/gstin-validator",
		offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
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
				<Badge variant="outline">Free Finance Tool • Mod-36 Checksum</Badge>
				<h1 className="mt-4 font-bold text-3xl tracking-tight sm:text-4xl">
					Indian GSTIN Validator &amp; State Decoder
				</h1>
				<p className="mt-3 text-muted-foreground text-sm leading-relaxed sm:text-base">
					Verify any 15-character Indian GST Identification Number instantly using
					the official Mod-36 checksum algorithm, extract the embedded PAN, and
					decode the registered state/UT. Built into every ReimburseX expense audit.
				</p>

				<div className="mt-8 rounded-xl border bg-card p-6">
					<label className="block font-medium text-sm" htmlFor="gstin-input">
						Enter 15-character GSTIN
					</label>
					<input
						className="mt-2 w-full rounded-lg border bg-background px-4 py-2.5 font-mono text-base uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-primary"
						id="gstin-input"
						maxLength={15}
						onChange={(e) => setInput(e.target.value)}
						placeholder="29AABCU9603R1ZM"
						value={input}
					/>
					<div className="mt-3 flex flex-wrap gap-2 text-xs">
						<button
							className="rounded border px-2.5 py-1 hover:bg-muted"
							onClick={() => setInput("29AABCU9603R1ZM")}
							type="button"
						>
							Valid Karnataka Example
						</button>
						<button
							className="rounded border px-2.5 py-1 hover:bg-muted"
							onClick={() => setInput("27AAACR5055K1Z7")}
							type="button"
						>
							Valid Maharashtra Example
						</button>
						<button
							className="rounded border px-2.5 py-1 hover:bg-muted"
							onClick={() => setInput("29AABCU9603R1ZZ")}
							type="button"
						>
							Invalid Checksum Example
						</button>
					</div>

					{result ? (
						<div
							className={`mt-6 rounded-lg border p-4 ${
								result.valid
									? "border-emerald-500/40 bg-emerald-500/5"
									: "border-destructive/40 bg-destructive/5"
							}`}
						>
							<div className="flex items-center gap-2 font-medium text-sm">
								{result.valid ? (
									<CheckCircle2Icon className="size-4 text-emerald-600" />
								) : (
									<XCircleIcon className="size-4 text-destructive" />
								)}
								<span>{result.reason}</span>
							</div>
							{result.stateName ? (
								<dl className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
									<div>
										<dt className="text-muted-foreground">State / UT</dt>
										<dd className="mt-0.5 font-medium">
											{result.stateName} ({result.stateCode})
										</dd>
									</div>
									<div>
										<dt className="text-muted-foreground">Embedded PAN</dt>
										<dd className="mt-0.5 font-medium font-mono">{result.pan}</dd>
									</div>
									<div>
										<dt className="text-muted-foreground">Entity / Checksum</dt>
										<dd className="mt-0.5 font-medium font-mono">
											#{result.entityNumber} / {result.checksumChar}
										</dd>
									</div>
								</dl>
							) : null}
						</div>
					) : null}
				</div>

				<div className="mt-10 rounded-xl border bg-muted/20 p-6">
					<h2 className="font-semibold text-base">
						Automate GSTIN checks on every employee claim
					</h2>
					<p className="mt-1 text-muted-foreground text-sm">
						ReimburseX automatically validates vendor GSTINs across web uploads and
						Claude/Cursor MCP submissions.
					</p>
					<div className="mt-4 flex flex-wrap gap-3">
						<Link className={buttonVariants()} href="/auth">
							Start Free Workspace
							<ArrowRightIcon className="size-4" />
						</Link>
						<Link
							className={buttonVariants({ variant: "outline" })}
							href="/tools/fx-expense-calculator"
						>
							Try FX Expense Calculator
						</Link>
					</div>
				</div>
			</main>
		</div>
	);
}
