import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/env";
import { db } from "@/server/db";

const DEMO_EMAIL = "demo@maheshs.site";
const DEFAULT_MCP_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getSigningSecret(): string | null {
	const secret = env.BETTER_AUTH_SECRET ?? process.env.BETTER_AUTH_SECRET;
	if (!secret || secret.length < 16) {
		return null;
	}
	return secret;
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
 * Creates a signed, expiring MCP token for a user + organization.
 */
export function createMcpToken(
	userId: string,
	organizationId: string,
	ttlSeconds = DEFAULT_MCP_TTL_SECONDS,
): string {
	const secret = getSigningSecret();
	if (!secret) {
		throw new Error("BETTER_AUTH_SECRET is required to sign MCP tokens.");
	}
	const now = Math.floor(Date.now() / 1000);
	const payload = Buffer.from(
		JSON.stringify({
			uid: userId,
			oid: organizationId,
			iat: now,
			exp: now + ttlSeconds,
		}),
		"utf8",
	).toString("base64url");
	const sig = createHmac("sha256", secret).update(payload).digest("base64url");
	return `rx_${payload}.${sig}`;
}

export function createOAuthAuthorizationCode(input: {
	userId: string;
	organizationId: string;
	redirectUri: string;
	codeChallenge: string;
	clientId: string;
}): string {
	const secret = getSigningSecret();
	if (!secret) {
		throw new Error("BETTER_AUTH_SECRET is required to sign OAuth codes.");
	}
	const exp = Math.floor(Date.now() / 1000) + 300; // 5 minutes
	const payload = Buffer.from(
		JSON.stringify({
			uid: input.userId,
			oid: input.organizationId,
			ru: input.redirectUri,
			cc: input.codeChallenge,
			cid: input.clientId,
			exp,
		}),
		"utf8",
	).toString("base64url");
	const sig = createHmac("sha256", secret).update(payload).digest("base64url");
	return `rxcode_${payload}.${sig}`;
}

export function verifyOAuthAuthorizationCode(code: string): {
	userId: string;
	organizationId: string;
	redirectUri: string;
	codeChallenge: string;
	clientId: string;
} | null {
	const secret = getSigningSecret();
	if (!secret || !code.startsWith("rxcode_")) return null;
	const raw = code.slice(7);
	const dotIdx = raw.indexOf(".");
	if (dotIdx === -1) return null;

	const payload = raw.slice(0, dotIdx);
	const providedSig = raw.slice(dotIdx + 1);
	const expectedSig = createHmac("sha256", secret)
		.update(payload)
		.digest("base64url");

	const a = Buffer.from(providedSig, "utf8");
	const b = Buffer.from(expectedSig, "utf8");
	if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

	try {
		const decoded = JSON.parse(
			Buffer.from(payload, "base64url").toString("utf8"),
		) as {
			uid?: string;
			oid?: string;
			ru?: string;
			cc?: string;
			cid?: string;
			exp?: number;
		};
		const now = Math.floor(Date.now() / 1000);
		if (
			!decoded.uid ||
			!decoded.oid ||
			!decoded.ru ||
			!decoded.cc ||
			!decoded.cid ||
			typeof decoded.exp !== "number" ||
			decoded.exp < now
		) {
			return null;
		}
		return {
			userId: decoded.uid,
			organizationId: decoded.oid,
			redirectUri: decoded.ru,
			codeChallenge: decoded.cc,
			clientId: decoded.cid,
		};
	} catch {
		return null;
	}
}

function parseAndVerifyToken(
	token: string,
): { uid: string; oid: string } | null {
	const secret = getSigningSecret();
	if (!secret || !token.startsWith("rx_")) return null;
	const raw = token.slice(3);
	const dotIdx = raw.indexOf(".");
	if (dotIdx === -1) return null;

	const payload = raw.slice(0, dotIdx);
	const providedSig = raw.slice(dotIdx + 1);
	const expectedSig = createHmac("sha256", secret)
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
		) as { uid?: unknown; oid?: unknown; exp?: unknown };
		if (
			typeof decoded.exp === "number" &&
			decoded.exp < Math.floor(Date.now() / 1000)
		) {
			return null;
		}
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
 * or `?token=<token>` query parameter. Also supports `token=demo` when DEMO_MODE=true.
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
