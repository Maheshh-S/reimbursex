import { NextResponse } from "next/server";

export function GET(req: Request) {
	const origin = new URL(req.url).origin;
	const baseUrl = process.env.BETTER_AUTH_URL ?? origin;

	return NextResponse.json(
		{
			resource: `${baseUrl}/api/mcp`,
			authorization_servers: [baseUrl],
			bearer_methods_supported: ["header"],
			scopes_supported: ["mcp:tools", "mcp:read", "mcp:write"],
		},
		{ headers: { "Cache-Control": "public, max-age=3600" } },
	);
}
