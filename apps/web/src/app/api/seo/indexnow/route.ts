import { NextResponse } from "next/server";

/**
 * Optional Bing / IndexNow ping endpoint for Phase 2 SEO automation.
 * Set INDEXNOW_KEY in environment variables to enable live search-engine pings.
 */
export async function POST(req: Request) {
	const key = process.env.INDEXNOW_KEY;
	if (!key) {
		return NextResponse.json(
			{
				ok: false,
				configured: false,
				message: "INDEXNOW_KEY is not configured.",
			},
			{ status: 200 },
		);
	}

	const baseUrl =
		process.env.BETTER_AUTH_URL ?? "https://reimbursex.maheshs.tech";
	const body = (await req.json().catch(() => ({}))) as { urls?: string[] };
	const urlList =
		Array.isArray(body.urls) && body.urls.length > 0
			? body.urls
			: [
					`${baseUrl}/`,
					`${baseUrl}/pricing`,
					`${baseUrl}/docs`,
					`${baseUrl}/tools/gstin-validator`,
					`${baseUrl}/tools/fx-expense-calculator`,
				];

	const res = await fetch("https://api.indexnow.org/indexnow", {
		method: "POST",
		headers: { "Content-Type": "application/json; charset=utf-8" },
		body: JSON.stringify({
			host: new URL(baseUrl).host,
			key,
			urlList,
		}),
	});

	return NextResponse.json({
		ok: res.ok,
		status: res.status,
		count: urlList.length,
	});
}
