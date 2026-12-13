import { NextResponse } from "next/server";
import { getCurrentSession } from "@/server/better-auth/session";
import { createOAuthAuthorizationCode } from "@/server/mcp/auth";

export async function POST(req: Request) {
	const session = await getCurrentSession();
	if (!session?.user || !session.session.activeOrganizationId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const form = await req.formData();
	const clientId = String(form.get("client_id") ?? "mcp-client");
	const redirectUri = String(form.get("redirect_uri") ?? "");
	const state = String(form.get("state") ?? "");
	const codeChallenge = String(form.get("code_challenge") ?? "");

	const isValidRedirect =
		redirectUri.startsWith("https://") ||
		redirectUri.startsWith("http://localhost") ||
		redirectUri.startsWith("http://127.0.0.1") ||
		redirectUri.startsWith("cursor://") ||
		redirectUri.startsWith("vscode://");

	if (!isValidRedirect || !codeChallenge) {
		return NextResponse.json({ error: "invalid_request" }, { status: 400 });
	}

	const code = createOAuthAuthorizationCode({
		userId: session.user.id,
		organizationId: session.session.activeOrganizationId,
		redirectUri,
		codeChallenge,
		clientId,
	});

	const target = new URL(redirectUri);
	target.searchParams.set("code", code);
	if (state) target.searchParams.set("state", state);

	return NextResponse.redirect(target.toString(), 303);
}
