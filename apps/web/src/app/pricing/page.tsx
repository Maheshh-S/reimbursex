import type { Metadata } from "next";
import {
	MarketingNavbar,
	PricingSection,
} from "@/components/marketing-landing";

export const metadata: Metadata = {
	title: "Pricing | ReimburseX",
	description:
		"Simple INR seat-based pricing with zero AI markup for Indian startups, SMBs, and college clubs.",
};

export default function PricingPage() {
	return (
		<div className="min-h-screen bg-background text-foreground">
			<MarketingNavbar />
			<PricingSection />
		</div>
	);
}
