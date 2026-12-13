import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
	createMcpToken,
	verifyOAuthAuthorizationCode,
} from "@/server/mcp/auth";

export async function POST(req: Request) {
	const contentType = req.headers.get("content-type") ?? "";
	let params: Record<string, string> = {};

	if (contentType.includes("application/x-www-form-urlencoded")) {
		const text = await req.text();
		params = Object.fromEntries(new URLSearchParams(text).entries());
	} else {
		const json = (await req.json().catch(() => ({}))) as Record<string, unknown>;
		for (const [k, v] of Object.entries(json)) {
			if (typeof v === "string") params[k] = v;
		}
	}

	const grantType = params.grant_type;
	const code = params.code ?? "";
	const redirectUri = params.redirect_uri ?? "";
	const codeVerifier = params.code_verifier ?? "";

	if (grantType !== "authorization_code" || !code || !codeVerifier) {
		return NextResponse.json({ error: "invalid_request" }, { status: 400 });
	}

	const verifiedCode = verifyOAuthAuthorizationCode(code);
	if (!verifiedCode || verifiedCode.redirectUri !== redirectUri) {
		return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
	}

	const computedChallenge = crypto
		.createHash("sha256")
		.update(codeVerifier)
		.digest("base64url");

	if (computedChallenge !== verifiedCode.codeChallenge) {
		return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
	}

	const accessToken = createMcpToken(
		verifiedCode.userId,
		verifiedCode.organizationId,
	);

	return NextResponse.json({
		access_token: accessToken,
		token_type: "Bearer",
		expires_in: 60 * 60 * 24 * 30,
		scope: "mcp:tools mcp:read mcp:write",
	});
}
