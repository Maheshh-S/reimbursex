import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
	const baseUrl =
		process.env.BETTER_AUTH_URL ?? "https://reimbursex.maheshs.tech";
	return {
		rules: [
			{
				userAgent: "*",
				allow: [
					"/",
					"/welcome",
					"/pricing",
					"/about",
					"/contact",
					"/docs",
					"/llms.txt",
					"/legal/",
				],
				disallow: ["/api/", "/admin/", "/settings/", "/reports/", "/dashboard"],
			},
		],
		sitemap: `${baseUrl}/sitemap.xml`,
	};
}
