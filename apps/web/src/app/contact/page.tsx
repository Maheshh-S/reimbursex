import type { Metadata } from "next";
import Link from "next/link";
import { MarketingNavbar } from "@/components/marketing-landing";

export const metadata: Metadata = {
	title: "Contact ReimburseX",
	description:
		"Get in touch with the ReimburseX team for onboarding, enterprise Indian INR expense management, MCP integrations, or support.",
	alternates: { canonical: "/contact" },
};

export default function ContactPage() {
	return (
		<div className="min-h-screen bg-background text-foreground">
			<MarketingNavbar />
			<main className="mx-auto max-w-3xl space-y-8 px-6 py-16">
				<header className="space-y-3">
					<h1 className="font-bold text-3xl tracking-tight sm:text-4xl">
						Contact ReimburseX
					</h1>
					<p className="text-base text-muted-foreground leading-relaxed">
						Questions about setting up your organization, configuring Streamable HTTP
						MCP for your team, or upgrading to Starter or Growth? Reach out directly.
					</p>
				</header>

				<section className="grid gap-6 sm:grid-cols-2">
					<div className="rounded-xl border bg-card p-6">
						<h2 className="font-semibold text-base">Support &amp; Onboarding</h2>
						<p className="mt-2 text-muted-foreground text-sm">
							Email us anytime for workspace onboarding, GST/Tally export setup, or
							custom SSO inquiries.
						</p>
						<a
							className="mt-3 inline-block font-medium text-sm underline"
							href="mailto:maheshdotwork@gmail.com"
						>
							maheshdotwork@gmail.com
						</a>
					</div>

					<div className="rounded-xl border bg-card p-6">
						<h2 className="font-semibold text-base">Location &amp; Source</h2>
						<p className="mt-2 text-muted-foreground text-sm">
							Mysuru, Karnataka, India
						</p>
						<a
							className="mt-3 inline-block font-medium text-sm underline"
							href="https://github.com/Maheshh-S/reimbursex"
							rel="noopener noreferrer"
							target="_blank"
						>
							github.com/Maheshh-S/reimbursex
						</a>
					</div>
				</section>

				<section className="rounded-xl border bg-muted/20 p-6 text-muted-foreground text-sm">
					<p>
						Looking for technical setup instructions? Visit our{" "}
						<Link className="text-foreground underline" href="/docs">
							API &amp; MCP Documentation
						</Link>{" "}
						or inspect{" "}
						<a className="text-foreground underline" href="/llms.txt">
							/llms.txt
						</a>
						.
					</p>
				</section>
			</main>
		</div>
	);
}
