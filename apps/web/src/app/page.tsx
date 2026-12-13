import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MarketingLanding } from "@/components/marketing-landing";
import { ROUTES } from "@/lib/routes";
import { getCurrentSession } from "@/server/better-auth/session";

export const metadata: Metadata = {
	title: "ReimburseX — Indian INR Expense & Reimbursement SaaS on Claude MCP",
	description:
		"Multi-tenant Indian INR expense & reimbursement SaaS powered by Streamable HTTP MCP. Submit GST bills via Claude or Cursor, verify receipts, enforce Cost Center budgets, and settle in one scan via UPI QR.",
	alternates: {
		canonical: "/",
	},
};

export default async function HomePage() {
	const session = await getCurrentSession();
	if (session?.user) {
		redirect(ROUTES.USER_DASHBOARD());
	}

	return <MarketingLanding />;
}
