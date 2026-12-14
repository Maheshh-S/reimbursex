import "@/styles/globals.css";

import { isRtlLocale } from "@reimbursex/i18n";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { CurrencyProvider } from "@/components/currency-provider";
import { FloatingPitchWidget } from "@/components/floating-pitch-widget";
import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/sonner";
import { PublicEnvScript } from "@/lib/runtime-env/public-env-script";
import { TRPCReactProvider } from "@/trpc/react";

export const metadata: Metadata = {
	metadataBase: new URL(
		process.env.BETTER_AUTH_URL ?? "https://reimbursex.maheshs.tech",
	),
	title: {
		default:
			"ReimburseX — Global Multi-Currency Expense & Reimbursement SaaS on Claude MCP",
		template: "%s | ReimburseX",
	},
	description:
		"Multi-tenant, multi-currency expense & reimbursement SaaS powered by Streamable HTTP MCP. Submit receipts via Claude or Cursor in 7 languages, convert 30+ FX currencies, enforce Cost Center budgets, and settle globally or via UPI QR.",
	keywords: [
		"ReimburseX",
		"expense management SaaS",
		"multi-currency reimbursement",
		"MCP expense server",
		"Claude MCP finance",
		"UPI QR reimbursement",
		"GSTIN validation",
		"startup expense software",
	],
	alternates: {
		canonical: "/",
	},
	robots: {
		index: true,
		follow: true,
	},
	icons: {
		icon: [
			{
				url: "/icons/ReimburseX-icon-light-filled.svg",
				type: "image/svg+xml",
				media: "(prefers-color-scheme: light)",
			},
			{
				url: "/icons/ReimburseX-icon-dark-filled.svg",
				type: "image/svg+xml",
				media: "(prefers-color-scheme: dark)",
			},
		],
		apple: "/icons/ReimburseX-icon-light-filled.svg",
	},
	openGraph: {
		title:
			"ReimburseX — Global Multi-Currency Expense & Reimbursement SaaS on Claude MCP",
		description:
			"Submit receipts via Claude or Cursor in 7 languages, convert 30+ FX currencies, enforce Cost Center budgets, and settle globally or via UPI QR.",
		images: ["/assets/reimbursex-logo-woodmark.png"],
		type: "website",
		siteName: "ReimburseX",
	},
	twitter: {
		card: "summary_large_image",
		title:
			"ReimburseX — Global Multi-Currency Expense & Reimbursement SaaS on Claude MCP",
		description:
			"Submit receipts via Claude or Cursor in 7 languages, convert 30+ FX currencies, enforce Cost Center budgets, and settle globally or via UPI QR.",
		images: ["/assets/reimbursex-logo-woodmark.png"],
	},
};

const inter = Inter({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
	variable: "--font-inter",
});

export default async function RootLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	const locale = await getLocale();

	return (
		<html
			className={inter.variable}
			dir={isRtlLocale(locale) ? "rtl" : "ltr"}
			lang={locale}
			suppressHydrationWarning
		>
			<head>
				{/* Injects runtime public env before deferred client bundles run. */}
				<PublicEnvScript />
			</head>
			<body className="min-h-screen bg-background font-sans antialiased">
				<NextIntlClientProvider>
					<Providers>
						<TRPCReactProvider>
							<CurrencyProvider>{children}</CurrencyProvider>
							<ReactQueryDevtools />
						</TRPCReactProvider>
						<Toaster />
						<FloatingPitchWidget />
					</Providers>
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
