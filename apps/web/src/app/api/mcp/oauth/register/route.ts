import crypto from "node:crypto";
import { NextResponse } from "next/server";

/**
 * RFC 7591 Dynamic Client Registration for MCP clients (Claude, ChatGPT, Cursor).
 */
export async function POST(req: Request) {
	const body = (await req.json().catch(() => null)) as {
		client_name?: string;
		redirect_uris?: unknown;
	} | null;

	const redirectUris = Array.isArray(body?.redirect_uris)
		? body.redirect_uris.filter(
				(u): u is string =>
					typeof u === "string" &&
					(u.startsWith("https://") ||
						u.startsWith("http://localhost") ||
						u.startsWith("http://127.0.0.1") ||
						u.startsWith("cursor://") ||
						u.startsWith("vscode://")),
			)
		: [];

	if (redirectUris.length === 0) {
		return NextResponse.json(
			{
				error: "invalid_redirect_uri",
				error_description: "At least one valid redirect_uri is required.",
			},
			{ status: 400 },
		);
	}

	const clientId = `rx_client_${crypto.randomBytes(12).toString("hex")}`;
	return NextResponse.json(
		{
			client_id: clientId,
			client_name: body?.client_name ?? "MCP Client",
			redirect_uris: redirectUris,
			token_endpoint_auth_method: "none",
			grant_types: ["authorization_code"],
			response_types: ["code"],
		},
		{ status: 201 },
	);
}
