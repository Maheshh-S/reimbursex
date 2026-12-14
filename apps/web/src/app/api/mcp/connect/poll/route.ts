import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { decrypt } from "@/lib/banking/cryptic";
import { db } from "@/server/db";
import { checkMcpRateLimit } from "@/server/rate-limit";

const CORS_HEADERS = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "GET, OPTIONS",
	"Access-Control-Allow-Headers": "Content-Type, Authorization, x-poll-token",
};

export function OPTIONS() {
	return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: Request) {
	const url = new URL(req.url);
	const pollToken =
		url.searchParams.get("pollToken") ||
		req.headers.get("x-poll-token") ||
		req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
		"";

	if (!pollToken || pollToken.length < 16) {
		return NextResponse.json(
			{ status: "error", error: "Missing or invalid pollToken" },
			{ status: 400, headers: CORS_HEADERS },
		);
	}

	const pollTokenHash = createHash("sha256").update(pollToken).digest("hex");

	const rl = await checkMcpRateLimit(
		`mcp_connect_poll:${pollTokenHash.slice(0, 16)}`,
	);
	if (!rl.allowed) {
		return NextResponse.json(
			{ status: "rate_limited", error: "Slow down polling requests" },
			{ status: 429, headers: CORS_HEADERS },
		);
	}

	const connectSession = await db.mcpConnectSession.findUnique({
		where: { pollTokenHash },
	});

	if (!connectSession || connectSession.expiresAt < new Date()) {
		return NextResponse.json(
			{ status: "expired", error: "Pairing session expired or not found" },
			{ status: 410, headers: CORS_HEADERS },
		);
	}

	if (connectSession.status === "PENDING") {
		return NextResponse.json(
			{ status: "pending" },
			{ status: 200, headers: CORS_HEADERS },
		);
	}

	if (connectSession.status === "CONSUMED") {
		return NextResponse.json(
			{ status: "consumed", error: "Pairing session already consumed" },
			{ status: 410, headers: CORS_HEADERS },
		);
	}

	// Atomically claim AUTHORIZED -> CONSUMED so the encrypted token can only be retrieved once
	const claimed = await db.mcpConnectSession.updateMany({
		where: {
			id: connectSession.id,
			status: "AUTHORIZED",
		},
		data: {
			status: "CONSUMED",
		},
	});

	if (
		claimed.count === 0 ||
		!connectSession.encryptedToken ||
		!connectSession.organizationId
	) {
		return NextResponse.json(
			{ status: "consumed", error: "Pairing session already consumed" },
			{ status: 410, headers: CORS_HEADERS },
		);
	}

	const accessToken = decrypt(connectSession.encryptedToken);
	const org = await db.organization.findUnique({
		where: { id: connectSession.organizationId },
		select: { id: true, name: true },
	});

	const endpoint = `${url.origin}/api/mcp`;

	return NextResponse.json(
		{
			status: "authorized",
			endpoint,
			accessToken,
			tokenType: "Bearer",
			organizationId: connectSession.organizationId,
			organizationName: org?.name ?? "ReimburseX Workspace",
		},
		{ status: 200, headers: CORS_HEADERS },
	);
}
