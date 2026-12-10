import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
	const baseUrl =
		process.env.BETTER_AUTH_URL ?? "https://reimbursex.maheshs.tech";
	const now = new Date();
	return [
		{ url: `${baseUrl}/welcome`, lastModified: now, priority: 1.0 },
		{ url: `${baseUrl}/pricing`, lastModified: now, priority: 0.9 },
		{ url: `${baseUrl}/auth`, lastModified: now, priority: 0.8 },
		{ url: `${baseUrl}/legal/privacy-policy`, lastModified: now, priority: 0.3 },
		{ url: `${baseUrl}/legal/terms-of-use`, lastModified: now, priority: 0.3 },
	];
}
