import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { checkMcpRateLimit } from "@/server/rate-limit";

const CORS_HEADERS = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "POST, OPTIONS",
	"Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const PAIR_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generatePairCode(): string {
	const bytes = randomBytes(8);
	let code = "";
	for (let i = 0; i < 8; i++) {
		const b = bytes[i] ?? 0;
		code += PAIR_CHARS[b % PAIR_CHARS.length] ?? "X";
	}
	return `RX-${code.slice(0, 4)}-${code.slice(4, 8)}`;
}

export function OPTIONS() {
	return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: Request) {
	const ip =
		req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
		req.headers.get("x-real-ip") ||
		"anonymous";

	const rl = await checkMcpRateLimit(`mcp_connect_start:${ip}`);
	if (!rl.allowed) {
		return NextResponse.json(
			{ error: "Rate limit exceeded. Please try again shortly." },
			{ status: 429, headers: CORS_HEADERS },
		);
	}

	const pairCode = generatePairCode();
	const pollToken = randomBytes(32).toString("hex");
	const pollTokenHash = createHash("sha256").update(pollToken).digest("hex");
	const expiresIn = 300;
	const expiresAt = new Date(Date.now() + expiresIn * 1000);

	// Opportunistically clean up expired sessions so the table stays lean
	await db.mcpConnectSession.deleteMany({
		where: { expiresAt: { lt: new Date() } },
	});

	await db.mcpConnectSession.create({
		data: {
			pairCode,
			pollTokenHash,
			status: "PENDING",
			expiresAt,
		},
	});

	const origin = new URL(req.url).origin;
	const connectUrl = `${origin}/mcp/connect?code=${encodeURIComponent(pairCode)}`;
	const pollUrl = `${origin}/api/mcp/connect/poll?pollToken=${encodeURIComponent(pollToken)}`;

	return NextResponse.json(
		{
			connectUrl,
			pairCode,
			pollToken,
			pollUrl,
			expiresIn,
			instructions:
				"Open connectUrl in the user's browser so they can sign in and approve workspace access, then poll pollUrl until status is 'authorized'.",
		},
		{ status: 201, headers: CORS_HEADERS },
	);
}
