"use client";

import { Badge, buttonVariants } from "@reimbursex/ui";
import {
	ArrowRightIcon,
	BotIcon,
	CheckIcon,
	LockIcon,
	QrCodeIcon,
	ReceiptIcon,
	ShieldCheckIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { getPublicRuntimeEnv } from "@/lib/runtime-env/public";

const PRICING_TIERS = [
	{
		name: "Campus / Beta",
		price: "₹0",
		period: "/month",
		seats: "Up to 10 members",
		description: "For college clubs, student fests, and early beta teams.",
		features: [
			"Unlimited INR expense reports",
			"S3 receipt storage & inline preview",
			"Instant UPI QR settlement",
			"Remote Streamable HTTP MCP (/api/mcp)",
		],
		cta: "Start Free",
		href: "/auth",
		highlighted: false,
	},
	{
		name: "Starter",
		price: "₹999",
		period: "/month",
		seats: "Up to 10 seats",
		description: "For fast-moving Indian startups & lean finance teams.",
		features: [
			"Everything in Campus / Beta",
			"Cost Center budget caps & alerts",
			"Duplicate & 15-char GSTIN guard",
			"Slack & Discord webhook alerts",
		],
		cta: "Start 14-Day Free Trial",
		href: "/auth",
		highlighted: true,
	},
	{
		name: "Growth",
		price: "₹2,499",
		period: "/month",
		seats: "Up to 25 seats",
		description: "For scaling teams automating onboarding and payouts.",
		features: [
			"Everything in Starter",
			"Domain Auto-Join rules (@company.in)",
			"UTR & Razorpay payout tracking",
			"Hono PDFKit & CSV audit exports",
		],
		cta: "Start 14-Day Free Trial",
		href: "/auth",
		highlighted: false,
	},
	{
		name: "Scale",
		price: "₹6,999",
		period: "/month",
		seats: "Up to 100 seats",
		description: "For multi-club campuses & multi-department organizations.",
		features: [
			"Everything in Growth",
			"Upstash Redis rate-limited MCP",
			"AES-256-GCM banking snapshots",
			"Priority onboarding & SLA",
		],
		cta: "Get Started",
		href: "/auth",
		highlighted: false,
	},
];

export function MarketingNavbar() {
	return (
		<header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
			<div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
				<Link
					className="flex items-center gap-2 font-semibold text-base tracking-tight"
					href="/welcome"
				>
					<span className="flex size-7 items-center justify-center rounded-md bg-foreground font-bold text-background text-xs">
						R
					</span>
					<span>ReimburseX</span>
				</Link>
				<nav className="flex items-center gap-4 text-sm sm:gap-6">
					<Link
						className="hidden text-muted-foreground transition-colors hover:text-foreground sm:inline"
						href="/welcome#how-it-works"
					>
						How it works
					</Link>
					<Link
						className="text-muted-foreground transition-colors hover:text-foreground"
						href="/docs"
					>
						Docs
					</Link>
					<Link
						className="hidden text-muted-foreground transition-colors hover:text-foreground md:inline"
						href="/tools/gstin-validator"
					>
						Free Tools
					</Link>
					<Link
						className="text-muted-foreground transition-colors hover:text-foreground"
						href="/pricing"
					>
						Pricing
					</Link>
					<LocaleSwitcher className="hidden sm:inline-flex" />
					<Link
						className={buttonVariants({ size: "sm", variant: "outline" })}
						href="/auth"
					>
						Sign in
					</Link>
				</nav>
			</div>
		</header>
	);
}

export function PricingSection() {
	return (
		<section className="mx-auto max-w-6xl px-6 py-20" id="pricing">
			<div className="mx-auto max-w-2xl text-center">
				<Badge variant="secondary">Transparent INR Pricing</Badge>
				<h2 className="mt-3 font-bold text-3xl tracking-tight sm:text-4xl">
					Zero AI markup. Pay only for seats.
				</h2>
				<p className="mt-3 text-muted-foreground text-sm sm:text-base">
					Because your team brings its own Claude, Cursor, or ChatGPT subscription
					via MCP, we never charge token markups.
				</p>
			</div>

			<div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
				{PRICING_TIERS.map((tier) => (
					<div
						className={`flex flex-col justify-between rounded-xl border p-6 ${
							tier.highlighted
								? "border-foreground bg-card shadow-md ring-1 ring-foreground/10"
								: "bg-card"
						}`}
						key={tier.name}
					>
						<div>
							<div className="flex items-center justify-between">
								<h3 className="font-semibold text-base">{tier.name}</h3>
								{tier.highlighted && (
									<Badge className="text-[11px]" variant="default">
										Popular
									</Badge>
								)}
							</div>
							<div className="mt-4 flex items-baseline gap-1">
								<span className="font-bold text-3xl tracking-tight">{tier.price}</span>
								<span className="text-muted-foreground text-xs">{tier.period}</span>
							</div>
							<p className="mt-1 font-medium text-muted-foreground text-xs">
								{tier.seats}
							</p>
							<p className="mt-3 text-muted-foreground text-xs leading-relaxed">
								{tier.description}
							</p>
							<ul className="mt-5 space-y-2.5 text-xs">
								{tier.features.map((feat) => (
									<li className="flex items-start gap-2" key={feat}>
										<CheckIcon className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
										<span>{feat}</span>
									</li>
								))}
							</ul>
						</div>
						<Link
							className={buttonVariants({
								className: "mt-6 w-full",
								variant: tier.highlighted ? "default" : "outline",
								size: "sm",
							})}
							href={tier.href}
						>
							{tier.cta}
						</Link>
					</div>
				))}
			</div>
		</section>
	);
}

const FAQ_ITEMS = [
	{
		question: "What is ReimburseX?",
		answer:
			"ReimburseX is a multi-tenant, multi-currency expense and reimbursement SaaS that connects directly to Claude, Cursor, and ChatGPT via Streamable HTTP MCP with zero server-side AI inference cost.",
	},
	{
		question: "How does multi-currency conversion work?",
		answer:
			"Employees can submit claims in 30+ foreign currencies (USD, EUR, GBP, AED, SGD, JPY, AUD, CAD, and more). ReimburseX fetches live ECB/FX rates cached in Upstash Redis and locks the converted ledger amount in your workspace base currency.",
	},
	{
		question: "Which languages and regions are supported?",
		answer:
			"ReimburseX ships full 1,136-key localization across 7 languages — English, Hindi, German, Spanish, French, Japanese, and Arabic (with full RTL layout) — plus native Indian GSTIN Mod-36 validation and instant UPI QR payouts.",
	},
	{
		question: "How are bank accounts and receipts secured?",
		answer:
			"UPI IDs and bank/IFSC details are encrypted at rest with AES-256-GCM, locked via immutable submission-time banking snapshots, and receipts are served through an authenticated S3 proxy. Auditors can review claims via HMAC-signed shareable links (/r/[token]).",
	},
];

const STRUCTURED_DATA = {
	"@context": "https://schema.org",
	"@graph": [
		{
			"@type": "WebSite",
			name: "ReimburseX",
			url: "https://reimbursex.maheshs.tech",
		},
		{
			"@type": "SoftwareApplication",
			name: "ReimburseX",
			applicationCategory: "BusinessApplication",
			operatingSystem: "Web",
			url: "https://reimbursex.maheshs.tech",
			description:
				"Multi-tenant, multi-currency expense & reimbursement SaaS powered by Streamable HTTP MCP. Submit receipts via Claude or Cursor in 7 languages, convert 30+ FX currencies, enforce Cost Center budgets, and settle globally or via UPI QR.",
			keywords:
				"expense management SaaS, multi-currency reimbursement, Claude MCP server, UPI QR payout, GSTIN verification",
			featureList: [
				"11-tool Streamable HTTP MCP Server (/api/mcp)",
				"30+ Currency Live FX Conversion (ECB + Upstash Redis)",
				"7-Language Localization including Arabic RTL",
				"Cost Center Budgets & Duplicate / GSTIN Checksum Guardrails",
				"AES-256-GCM Encrypted Payouts & UPI QR Settlement",
				"HMAC-Signed Shareable Audit Links (/r/[token])",
			],
			offers: [
				{
					"@type": "Offer",
					name: "Campus / Beta",
					price: "0",
					priceCurrency: "INR",
				},
				{
					"@type": "Offer",
					name: "Starter",
					price: "999",
					priceCurrency: "INR",
				},
				{
					"@type": "Offer",
					name: "Growth",
					price: "2499",
					priceCurrency: "INR",
				},
				{
					"@type": "Offer",
					name: "Scale",
					price: "6999",
					priceCurrency: "INR",
				},
			],
		},
		{
			"@type": "Organization",
			name: "ReimburseX",
			url: "https://reimbursex.maheshs.tech",
			email: "maheshdotwork@gmail.com",
			sameAs: ["https://github.com/Maheshh-S/reimbursex"],
			contactPoint: {
				"@type": "ContactPoint",
				contactType: "customer support",
				email: "maheshdotwork@gmail.com",
				availableLanguage: [
					"English",
					"Hindi",
					"German",
					"Spanish",
					"French",
					"Japanese",
					"Arabic",
				],
			},
			address: {
				"@type": "PostalAddress",
				addressLocality: "Mysuru",
				addressRegion: "Karnataka",
				addressCountry: "IN",
			},
		},
		{
			"@type": "FAQPage",
			mainEntity: FAQ_ITEMS.map((item) => ({
				"@type": "Question",
				name: item.question,
				acceptedAnswer: {
					"@type": "Answer",
					text: item.answer,
				},
			})),
		},
	],
};

export function MarketingLanding() {
	const [demoMode, setDemoMode] = useState(false);

	useEffect(() => {
		setDemoMode(getPublicRuntimeEnv().demoMode);
	}, []);

	return (
		<div className="min-h-screen bg-background text-foreground">
			<script
				// biome-ignore lint/security/noDangerouslySetInnerHtml: static JSON-LD schema
				dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
				type="application/ld+json"
			/>
			<MarketingNavbar />

			{/* Hero */}
			<section className="mx-auto max-w-5xl px-6 pt-20 pb-16 text-center">
				<Badge className="gap-1.5" variant="outline">
					<span className="size-2 rounded-full bg-emerald-500" />
					MCP-Native • 30+ FX Currencies • 7 Languages • UPI QR &amp; GST Ready
				</Badge>
				<h1 className="mx-auto mt-5 max-w-3xl font-bold text-4xl tracking-tight sm:text-5xl">
					Global expense reimbursements that run on Claude, with zero AI inside.
				</h1>
				<p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground leading-relaxed sm:text-lg">
					Built for startups, companies, universities, and global teams. Prompt
					Claude or Cursor to file multi-currency claims; finance teams verify
					receipts, enforce Cost Center budgets, and settle globally or via UPI QR.
				</p>
				<div className="mt-8 flex flex-wrap items-center justify-center gap-3">
					<Link className={buttonVariants({ size: "lg" })} href="/auth">
						Start Free Workspace
						<ArrowRightIcon className="size-4" />
					</Link>
					<Link
						className={buttonVariants({ size: "lg", variant: "outline" })}
						href="/pricing"
					>
						View INR Pricing
					</Link>
				</div>
				{demoMode ? (
					<p className="mt-4 text-muted-foreground text-xs">
						Live Demo Account: <code className="font-mono">demo@maheshs.site</code> /{" "}
						<code className="font-mono">Demo@1234567</code>
					</p>
				) : null}
			</section>

			{/* How It Works */}
			<section className="border-y bg-muted/20 px-6 py-16" id="how-it-works">
				<div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
					<div className="rounded-xl border bg-card p-6">
						<BotIcon className="size-5 text-foreground" />
						<h3 className="mt-4 font-semibold text-base">
							1. Prompt Claude or Cursor
						</h3>
						<p className="mt-2 text-muted-foreground text-sm leading-relaxed">
							Connect your remote MCP URL once. Describe an expense or drop a bill in
							Claude — it matches your Cost Center and submits.
						</p>
					</div>
					<div className="rounded-xl border bg-card p-6">
						<ShieldCheckIcon className="size-5 text-foreground" />
						<h3 className="mt-4 font-semibold text-base">
							2. Automated Finance Guardrails
						</h3>
						<p className="mt-2 text-muted-foreground text-sm leading-relaxed">
							Built-in duplicate claim detection, 15-char GSTIN checksum checks, Cost
							Center budget bars, and inline S3 receipt previews.
						</p>
					</div>
					<div className="rounded-xl border bg-card p-6">
						<QrCodeIcon className="size-5 text-foreground" />
						<h3 className="mt-4 font-semibold text-base">
							3. Instant UPI QR &amp; UTR Settlement
						</h3>
						<p className="mt-2 text-muted-foreground text-sm leading-relaxed">
							Approve in one click, scan the generated UPI QR or simulate Razorpay
							payouts, record UTR numbers, and export clean INR PDFs.
						</p>
					</div>
				</div>
			</section>

			{/* Security Strip */}
			<section className="mx-auto max-w-6xl px-6 pt-16">
				<div className="grid gap-4 rounded-xl border bg-muted/20 p-6 sm:grid-cols-3">
					<div className="flex items-start gap-3">
						<LockIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
						<div>
							<p className="font-medium text-sm">AES-256-GCM Encrypted Payouts</p>
							<p className="text-muted-foreground text-xs">
								UPI IDs &amp; IFSC details encrypted at rest + immutable submission
								snapshots.
							</p>
						</div>
					</div>
					<div className="flex items-start gap-3">
						<ReceiptIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
						<div>
							<p className="font-medium text-sm">S3 Receipt Proxy</p>
							<p className="text-muted-foreground text-xs">
								Authenticated inline GST invoice previews with zero CORS failures.
							</p>
						</div>
					</div>
					<div className="flex items-start gap-3">
						<ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
						<div>
							<p className="font-medium text-sm">Multi-Tenant RBAC</p>
							<p className="text-muted-foreground text-xs">
								Strict Owner, Admin, and Member isolation + domain auto-join rules.
							</p>
						</div>
					</div>
				</div>
			</section>

			<PricingSection />

			{/* FAQ for Users & AI Answer Engines */}
			<section className="mx-auto max-w-4xl px-6 py-16" id="faq">
				<h2 className="text-center font-bold text-2xl tracking-tight sm:text-3xl">
					Frequently Asked Questions
				</h2>
				<div className="mt-8 grid gap-4 sm:grid-cols-2">
					{FAQ_ITEMS.map((item) => (
						<div className="rounded-xl border bg-card p-5" key={item.question}>
							<h3 className="font-semibold text-sm">{item.question}</h3>
							<p className="mt-2 text-muted-foreground text-xs leading-relaxed">
								{item.answer}
							</p>
						</div>
					))}
				</div>
			</section>

			<footer className="border-t py-8 text-center text-muted-foreground text-xs">
				<div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-2 px-6">
					<span>ReimburseX • Built for Global Teams, Startups &amp; Campuses</span>
					<Link className="underline hover:text-foreground" href="/about">
						About
					</Link>
					<Link className="underline hover:text-foreground" href="/docs">
						API &amp; MCP Docs
					</Link>
					<Link className="underline hover:text-foreground" href="/pricing">
						Pricing
					</Link>
					<Link
						className="underline hover:text-foreground"
						href="/tools/gstin-validator"
					>
						GSTIN Validator
					</Link>
					<Link
						className="underline hover:text-foreground"
						href="/tools/fx-expense-calculator"
					>
						FX Calculator
					</Link>
					<Link
						className="underline hover:text-foreground"
						href="/compare/reimbursex-vs-expensify"
					>
						vs Expensify
					</Link>
					<Link
						className="underline hover:text-foreground"
						href="/solutions/startups"
					>
						For Startups
					</Link>
					<Link className="underline hover:text-foreground" href="/contact">
						Contact
					</Link>
					<a className="underline hover:text-foreground" href="/llms.txt">
						llms.txt
					</a>
					<a
						className="underline hover:text-foreground"
						href="https://github.com/Maheshh-S/reimbursex"
						rel="noopener noreferrer"
						target="_blank"
					>
						GitHub
					</a>
					<Link
						className="underline hover:text-foreground"
						href="/legal/privacy-policy"
					>
						Privacy
					</Link>
					<Link
						className="underline hover:text-foreground"
						href="/legal/terms-of-use"
					>
						Terms
					</Link>
				</div>
			</footer>
		</div>
	);
}
