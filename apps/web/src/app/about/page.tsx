import type { Metadata } from "next";
import Link from "next/link";
import { MarketingNavbar } from "@/components/marketing-landing";

export const metadata: Metadata = {
	title: "About ReimburseX",
	description:
		"Learn how ReimburseX brings MCP-native expense filing, Indian GSTIN validation, Cost Center budgeting, and instant UPI QR payouts to startups and campus organizations.",
	alternates: { canonical: "/about" },
};

export default function AboutPage() {
	return (
		<div className="min-h-screen bg-background text-foreground">
			<MarketingNavbar />
			<main className="mx-auto max-w-4xl space-y-10 px-6 py-16">
				<header className="space-y-4">
					<h1 className="font-bold text-3xl tracking-tight sm:text-4xl">
						About ReimburseX
					</h1>
					<p className="text-base text-muted-foreground leading-relaxed">
						ReimburseX is an Indian INR expense and reimbursement platform built in
						Mysuru, Karnataka, designed for startups, SMBs, and campus clubs that want
						financial rigor without spreadsheet chaos.
					</p>
				</header>

				<section className="grid gap-6 sm:grid-cols-2">
					<div className="rounded-xl border bg-card p-6">
						<h2 className="font-semibold text-lg">Zero Server-Side AI Cost</h2>
						<p className="mt-2 text-muted-foreground text-sm leading-relaxed">
							Instead of charging inflated AI markups, ReimburseX exposes a Streamable
							HTTP Model Context Protocol (MCP) server at{" "}
							<code className="font-mono text-xs">/api/mcp</code>. Employees and
							students connect their own Claude, Cursor, or ChatGPT client to file and
							audit claims naturally.
						</p>
					</div>
					<div className="rounded-xl border bg-card p-6">
						<h2 className="font-semibold text-lg">Built for Indian Compliance</h2>
						<p className="mt-2 text-muted-foreground text-sm leading-relaxed">
							Every workflow is native to INR (₹): 15-character GSTIN Mod-36 checksum
							verification, duplicate claim detection, Cost Center budget caps, instant
							UPI QR settlement, and Tally/Zoho-ready CSV and PDF exports.
						</p>
					</div>
				</section>

				<section className="space-y-3 rounded-xl border bg-muted/20 p-6">
					<h2 className="font-semibold text-lg">Security &amp; Multi-Tenancy</h2>
					<p className="text-muted-foreground text-sm leading-relaxed">
						UPI IDs and IFSC payout details are encrypted at rest with AES-256-GCM,
						submitted reports lock an immutable banking snapshot, MCP tokens use
						HMAC-SHA256 verification, and receipt attachments stream through an
						authenticated S3 proxy.
					</p>
					<div className="flex flex-wrap gap-4 pt-2 text-sm">
						<Link className="underline" href="/docs">
							Read API &amp; MCP Docs
						</Link>
						<Link className="underline" href="/pricing">
							View INR Pricing
						</Link>
						<Link className="underline" href="/contact">
							Contact Team
						</Link>
					</div>
				</section>
			</main>
		</div>
	);
}
