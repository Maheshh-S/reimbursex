import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MarketingLanding } from "@/components/marketing-landing";
import { ROUTES } from "@/lib/routes";
import { getCurrentSession } from "@/server/better-auth/session";

export const metadata: Metadata = {
	title:
		"ReimburseX — Global Multi-Currency Expense & Reimbursement SaaS on Claude MCP",
	description:
		"Multi-tenant, multi-currency expense & reimbursement SaaS powered by Streamable HTTP MCP. Submit receipts via Claude or Cursor in 7 languages, convert 30+ FX currencies, enforce Cost Center budgets, and settle globally or via UPI QR.",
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
