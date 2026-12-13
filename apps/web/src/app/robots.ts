import type { MetadataRoute } from "next";

const ALLOW_PUBLIC = [
	"/",
	"/welcome",
	"/pricing",
	"/about",
	"/contact",
	"/docs",
	"/llms.txt",
	"/legal/",
	"/.well-known/",
	"/tools/",
	"/compare/",
	"/solutions/",
];

const DISALLOW_PRIVATE = [
	"/api/",
	"/admin/",
	"/settings/",
	"/reports/",
	"/dashboard",
	"/onboarding",
	"/r/",
];

export default function robots(): MetadataRoute.Robots {
	const baseUrl =
		process.env.BETTER_AUTH_URL ?? "https://reimbursex.maheshs.tech";
	return {
		rules: [
			{
				userAgent: [
					"Googlebot",
					"Bingbot",
					"Applebot",
					"OAI-SearchBot",
					"ChatGPT-User",
					"Claude-SearchBot",
					"Claude-User",
					"PerplexityBot",
				],
				allow: ALLOW_PUBLIC,
				disallow: DISALLOW_PRIVATE,
			},
			{
				userAgent: ["GPTBot", "ClaudeBot", "Google-Extended"],
				allow: ALLOW_PUBLIC,
				disallow: DISALLOW_PRIVATE,
			},
			{
				userAgent: "*",
				allow: ALLOW_PUBLIC,
				disallow: DISALLOW_PRIVATE,
			},
		],
		sitemap: `${baseUrl}/sitemap.xml`,
	};
}
