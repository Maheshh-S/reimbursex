import { NextResponse } from "next/server";

export function GET(req: Request) {
	const origin = new URL(req.url).origin;
	const baseUrl = process.env.BETTER_AUTH_URL ?? origin;

	return NextResponse.json(
		{
			issuer: baseUrl,
			authorization_endpoint: `${baseUrl}/mcp/authorize`,
			token_endpoint: `${baseUrl}/api/mcp/oauth/token`,
			registration_endpoint: `${baseUrl}/api/mcp/oauth/register`,
			response_types_supported: ["code"],
			grant_types_supported: ["authorization_code"],
			token_endpoint_auth_methods_supported: ["none"],
			code_challenge_methods_supported: ["S256"],
			scopes_supported: ["mcp:tools", "mcp:read", "mcp:write"],
		},
		{ headers: { "Cache-Control": "public, max-age=3600" } },
	);
}
