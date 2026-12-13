import { createHmac, timingSafeEqual } from "node:crypto";

function getSecret(): string {
	return (
		process.env.BETTER_AUTH_SECRET ?? "reimbursex-dev-share-secret-change-in-prod"
	);
}

export function createReportShareToken(
	reportId: string,
	organizationId: string,
): string {
	const payload = Buffer.from(
		JSON.stringify({ rid: reportId, oid: organizationId }),
	).toString("base64url");
	const sig = createHmac("sha256", getSecret())
		.update(payload)
		.digest("base64url");
	return `${payload}.${sig}`;
}

export function verifyReportShareToken(
	token: string,
): { reportId: string; organizationId: string } | null {
	const parts = token.split(".");
	if (parts.length !== 2) return null;
	const [payload, sig] = parts;
	if (!payload || !sig) return null;

	const expected = createHmac("sha256", getSecret())
		.update(payload)
		.digest("base64url");
	const a = Buffer.from(sig);
	const b = Buffer.from(expected);
	if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

	try {
		const decoded = JSON.parse(
			Buffer.from(payload, "base64url").toString("utf8"),
		) as { rid?: unknown; oid?: unknown };
		if (typeof decoded.rid === "string" && typeof decoded.oid === "string") {
			return { reportId: decoded.rid, organizationId: decoded.oid };
		}
		return null;
	} catch {
		return null;
	}
}
