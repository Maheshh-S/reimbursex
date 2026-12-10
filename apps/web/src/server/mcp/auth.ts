import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/env";
import { db } from "@/server/db";

const DEMO_EMAIL = "demo@maheshs.site";

function getSigningSecret(): string {
	return (
		process.env.BETTER_AUTH_SECRET ??
		"reimbursex-dev-mcp-signing-secret-change-in-prod"
	);
}

export interface McpAuthContext {
	userId: string;
	userName: string;
	userEmail: string;
	organizationId: string;
	organizationName: string;
	orgRole: string;
}

/**
 * Creates a deterministic, signed MCP token for a user + organization.
 * Works both in `?token=...` query strings and `Authorization: Bearer ...`.
 */
export function createMcpToken(userId: string, organizationId: string): string {
	const payload = Buffer.from(
		JSON.stringify({ uid: userId, oid: organizationId }),
		"utf8",
	).toString("base64url");
	const sig = createHmac("sha256", getSigningSecret())
		.update(payload)
		.digest("base64url");
	return `rx_${payload}.${sig}`;
}

function parseAndVerifyToken(
	token: string,
): { uid: string; oid: string } | null {
	if (!token.startsWith("rx_")) return null;
	const raw = token.slice(3);
	const dotIdx = raw.indexOf(".");
	if (dotIdx === -1) return null;

	const payload = raw.slice(0, dotIdx);
	const providedSig = raw.slice(dotIdx + 1);
	const expectedSig = createHmac("sha256", getSigningSecret())
		.update(payload)
		.digest("base64url");

	const a = Buffer.from(providedSig, "utf8");
	const b = Buffer.from(expectedSig, "utf8");
	if (a.length !== b.length || !timingSafeEqual(a, b)) {
		return null;
	}

	try {
		const decoded = JSON.parse(
			Buffer.from(payload, "base64url").toString("utf8"),
		) as { uid?: unknown; oid?: unknown };
		if (
			typeof decoded.uid === "string" &&
			typeof decoded.oid === "string" &&
			decoded.uid.length > 0 &&
			decoded.oid.length > 0
		) {
			return { uid: decoded.uid, oid: decoded.oid };
		}
		return null;
	} catch {
		return null;
	}
}

/**
 * Extracts and verifies the MCP token from `Authorization: Bearer <token>`
 * or `?token=<token>` query parameter. Also supports `token=demo` for the
 * assignment demo workspace (`demo@maheshs.site`).
 */
export async function resolveMcpAuth(
	req: Request,
): Promise<McpAuthContext | null> {
	const url = new URL(req.url);
	const authHeader = req.headers.get("authorization");
	const bearerToken = authHeader?.startsWith("Bearer ")
		? authHeader.slice(7).trim()
		: null;
	const queryToken = url.searchParams.get("token")?.trim() ?? null;
	const token = bearerToken || queryToken;

	if (!token) return null;

	if (token === "demo") {
		if (!env.DEMO_MODE) return null;
		const user = await db.user.findUnique({
			where: { email: DEMO_EMAIL },
			select: {
				id: true,
				name: true,
				email: true,
				lastActiveOrganizationId: true,
				members: {
					orderBy: { createdAt: "asc" },
					take: 1,
					select: {
						role: true,
						organization: { select: { id: true, name: true } },
					},
				},
			},
		});
		if (!user) return null;
		const membership = user.members[0];
		if (!membership) return null;
		return {
			userId: user.id,
			userName: user.name ?? "Demo User",
			userEmail: user.email,
			organizationId: membership.organization.id,
			organizationName: membership.organization.name,
			orgRole: membership.role,
		};
	}

	const verified = parseAndVerifyToken(token);
	if (!verified) return null;

	const member = await db.member.findUnique({
		where: {
			userId_organizationId: {
				userId: verified.uid,
				organizationId: verified.oid,
			},
		},
		select: {
			role: true,
			user: { select: { id: true, name: true, email: true } },
			organization: { select: { id: true, name: true } },
		},
	});

	if (!member) return null;

	return {
		userId: member.user.id,
		userName: member.user.name ?? member.user.email,
		userEmail: member.user.email,
		organizationId: member.organization.id,
		organizationName: member.organization.name,
		orgRole: member.role,
	};
}
