import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
	const baseUrl =
		process.env.BETTER_AUTH_URL ?? "https://reimbursex.maheshs.tech";
	return {
		rules: [
			{
				userAgent: "*",
				allow: ["/", "/welcome", "/pricing", "/auth", "/legal/"],
				disallow: ["/api/", "/admin/", "/settings/", "/reports/"],
			},
		],
		sitemap: `${baseUrl}/sitemap.xml`,
	};
}
