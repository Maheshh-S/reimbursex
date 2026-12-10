import type { Metadata } from "next";
import { MarketingLanding } from "@/components/marketing-landing";

export const metadata: Metadata = {
	title: "Welcome | ReimburseX",
	description:
		"Multi-tenant Indian INR expense & reimbursement SaaS powered by Streamable HTTP MCP with zero AI inside.",
};

export default function WelcomePage() {
	return <MarketingLanding />;
}
