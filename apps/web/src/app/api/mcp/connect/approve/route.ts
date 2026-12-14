import { NextResponse } from "next/server";
import { z } from "zod";
import { encrypt } from "@/lib/banking/cryptic";
import { getCurrentSession } from "@/server/better-auth/session";
import { db } from "@/server/db";
import { createMcpToken } from "@/server/mcp/auth";

const approveSchema = z.object({
	pairCode: z.string().min(4).max(32),
	organizationId: z.string().min(1),
});

export async function POST(req: Request) {
	const session = await getCurrentSession();
	if (!session) {
		return NextResponse.json(
			{ error: "Authentication required" },
			{ status: 401 },
		);
	}

	let body: unknown;
	try {
		body = await req.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
	}

	const parsed = approveSchema.safeParse(body);
	if (!parsed.success) {
		return NextResponse.json(
			{ error: "Invalid pairing code or workspace" },
			{ status: 400 },
		);
	}

	const normalizedCode = parsed.data.pairCode.trim().toUpperCase();
	const { organizationId } = parsed.data;

	const membership = await db.member.findFirst({
		where: {
			userId: session.user.id,
			organizationId,
		},
		include: {
			organization: {
				select: { id: true, name: true },
			},
		},
	});

	if (!membership) {
		return NextResponse.json(
			{ error: "You do not have access to this workspace" },
			{ status: 403 },
		);
	}

	const connectSession = await db.mcpConnectSession.findUnique({
		where: { pairCode: normalizedCode },
	});

	if (!connectSession) {
		return NextResponse.json(
			{ error: "Pairing session not found" },
			{ status: 404 },
		);
	}

	if (connectSession.expiresAt < new Date()) {
		return NextResponse.json(
			{ error: "Pairing session has expired. Please request a new code." },
			{ status: 410 },
		);
	}

	if (connectSession.status !== "PENDING") {
		return NextResponse.json(
			{ error: "This pairing session has already been used." },
			{ status: 409 },
		);
	}

	const rawToken = createMcpToken(session.user.id, organizationId);
	const encryptedToken = encrypt(rawToken);

	await db.mcpConnectSession.update({
		where: { id: connectSession.id },
		data: {
			status: "AUTHORIZED",
			userId: session.user.id,
			organizationId,
			encryptedToken,
		},
	});

	return NextResponse.json({
		ok: true,
		organizationName: membership.organization.name,
	});
}
