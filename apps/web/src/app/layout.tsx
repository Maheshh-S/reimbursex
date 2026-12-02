import "@/styles/globals.css";

import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { FloatingPitchWidget } from "@/components/floating-pitch-widget";
import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/sonner";
import { PublicEnvScript } from "@/lib/runtime-env/public-env-script";
import { TRPCReactProvider } from "@/trpc/react";

export const metadata: Metadata = {
	metadataBase: new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000"),
	title: {
		default: "ReimburseX",
		template: "%s | ReimburseX",
	},
	description: "Expense reports for student initiatives",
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
		title: "ReimburseX",
		description: "Expense reports for student initiatives",
		images: ["/assets/reimbursex-logo-woodmark.png"],
		type: "website",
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
		<html className={inter.variable} lang={locale} suppressHydrationWarning>
			<head>
				{/* Injects runtime public env before deferred client bundles run. */}
				<PublicEnvScript />
			</head>
			<body className="min-h-screen bg-background font-sans antialiased">
				<NextIntlClientProvider>
					<Providers>
						<TRPCReactProvider>
							{children}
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
