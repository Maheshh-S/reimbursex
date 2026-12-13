import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const PUBLIC_MARKDOWN_PATHS = new Set([
	"/",
	"/welcome",
	"/pricing",
	"/about",
	"/contact",
	"/docs",
]);

const KNOWN_APP_PREFIXES = [
	"/auth",
	"/dashboard",
	"/reports",
	"/pre-spend",
	"/admin",
	"/settings",
	"/onboarding",
	"/accept-invitation",
	"/mcp",
	"/legal",
	"/r",
	"/tools",
	"/compare",
	"/solutions",
];

function isKnownPath(pathname: string): boolean {
	if (PUBLIC_MARKDOWN_PATHS.has(pathname)) return true;
	return KNOWN_APP_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
	);
}

export function proxy(request: NextRequest) {
	const { pathname } = request.nextUrl;
	const accept = request.headers.get("accept") ?? "";
	const wantsMarkdown = accept.includes("text/markdown");

	if (wantsMarkdown) {
		if (PUBLIC_MARKDOWN_PATHS.has(pathname) || pathname.startsWith("/legal/")) {
			const url = request.nextUrl.clone();
			url.pathname = "/api/agent-md";
			url.searchParams.set("path", pathname);
			return NextResponse.rewrite(url);
		}

		if (pathname === "/mcp") {
			const url = request.nextUrl.clone();
			url.pathname = "/api/agent-md";
			url.searchParams.set("path", "/docs");
			return NextResponse.rewrite(url);
		}

		if (!isKnownPath(pathname)) {
			const url = request.nextUrl.clone();
			url.pathname = "/api/agent-md";
			url.searchParams.set("path", pathname);
			url.searchParams.set("notFound", "1");
			return NextResponse.rewrite(url);
		}
	}

	const response = NextResponse.next();
	if (PUBLIC_MARKDOWN_PATHS.has(pathname) || pathname.startsWith("/legal/")) {
		response.headers.set("Vary", "Accept");
	}
	return response;
}

export const config = {
	matcher: [
		"/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|llms.txt|\\.well-known|assets|icons).*)",
	],
};
