import { Badge } from "@reimbursex/ui";
import { ArrowRightIcon, CheckCircle2Icon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarketingNavbar } from "@/components/marketing-landing";

interface SolutionData {
	slug: string;
	badge: string;
	title: string;
	subtitle: string;
	highlights: string[];
}

const SOLUTIONS: Record<string, SolutionData> = {
	startups: {
		slug: "startups",
		badge: "For Startups & Scaleups",
		title: "AI-Native Expense Management for Fast-Moving Startups",
		subtitle:
			"Let engineers and founders file AWS, travel, and client meal receipts straight from Claude or Cursor without paying per-seat AI add-ons.",
		highlights: [
			"Zero server-side AI cost via Streamable HTTP MCP (/api/mcp)",
			"Automated duplicate claim detection & Cost Center burn bars",
			"Multi-currency FX conversion across USD, INR, EUR, GBP, SGD, AED",
			"One-click Tally XML, Zoho Books, QuickBooks, and CSV exports",
		],
	},
	universities: {
		slug: "universities",
		badge: "For Universities & Campus Clubs",
		title: "Transparent Club & Fest Reimbursements for Colleges",
		subtitle:
			"Replace WhatsApp bill screenshots with Cost Center budgets per club, faculty/treasurer approvals, and instant UPI QR student payouts.",
		highlights: [
			"Free Campus tier for up to 10 club leads & treasurers",
			"Separate Cost Centers for tech fests, cultural clubs, and hackathons",
			"15-character Indian GSTIN validation + S3 receipt proofs",
			"HMAC-signed shareable audit links (/r/[token]) for faculty sign-off",
		],
	},
	nonprofits: {
		slug: "nonprofits",
		badge: "For Nonprofits & Grants",
		title: "Grant-Ready Expense Tracking & Immutable Audit Trails",
		subtitle:
			"Track every rupee or dollar against restricted grant Cost Centers and export board-ready audit packages in seconds.",
		highlights: [
			"Prevent self-approval & enforce receipt-above thresholds",
			"Immutable submission-time banking snapshots & AuditEvent logs",
			"7-language UI (English, Hindi, German, Spanish, French, Japanese, Arabic RTL)",
			"Read-only shareable audit links for external grant reviewers",
		],
	},
	"remote-teams": {
		slug: "remote-teams",
		badge: "For Distributed & Remote Teams",
		title: "Multi-Currency Reimbursements Across 30+ Currencies",
		subtitle:
			"Employees submit receipts in local currencies while finance settles from one unified base-currency ledger with live ECB FX rates.",
		highlights: [
			"Upstash-cached ECB/FX conversion locked at submission time",
			"Full RTL Arabic + 6 global languages out of the box",
			"Domain Auto-Join rules so teammates onboard in one click",
			"Slack & Discord approval webhooks for async distributed teams",
		],
	},
};

export function generateStaticParams() {
	return Object.keys(SOLUTIONS).map((slug) => ({ slug }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ slug: string }>;
}): Promise<Metadata> {
	const { slug } = await params;
	const data = SOLUTIONS[slug];
	if (!data) return {};
	return {
		title: data.title,
		description: data.subtitle,
		alternates: { canonical: `/solutions/${slug}` },
	};
}

export default async function SolutionPage({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const { slug } = await params;
	const data = SOLUTIONS[slug];
	if (!data) notFound();

	return (
		<div className="min-h-screen bg-background text-foreground">
			<MarketingNavbar />
			<main className="mx-auto max-w-3xl px-6 py-16">
				<Badge variant="outline">{data.badge}</Badge>
				<h1 className="mt-4 font-bold text-3xl tracking-tight sm:text-4xl">
					{data.title}
				</h1>
				<p className="mt-3 text-base text-muted-foreground leading-relaxed">
					{data.subtitle}
				</p>

				<ul className="mt-8 space-y-3 rounded-xl border bg-card p-6">
					{data.highlights.map((item) => (
						<li className="flex items-start gap-3 text-sm" key={item}>
							<CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-emerald-600" />
							<span>{item}</span>
						</li>
					))}
				</ul>

				<div className="mt-8 flex flex-wrap gap-3">
					<Link
						className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-medium text-primary-foreground text-sm hover:bg-primary/90"
						href="/auth"
					>
						Launch Free Workspace
						<ArrowRightIcon className="size-4" />
					</Link>
					<Link
						className="inline-flex items-center gap-2 rounded-lg border px-5 py-2.5 font-medium text-sm hover:bg-muted"
						href="/docs"
					>
						Read MCP Docs
					</Link>
				</div>
			</main>
		</div>
	);
}
