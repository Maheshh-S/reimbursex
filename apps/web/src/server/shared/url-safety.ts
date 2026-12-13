const PRIVATE_IPV4_PATTERNS = [
	/^127\./,
	/^10\./,
	/^192\.168\./,
	/^169\.254\./,
	/^172\.(1[6-9]|2\d|3[0-1])\./,
	/^0\./,
];

const BLOCKED_HOSTS = new Set([
	"localhost",
	"0.0.0.0",
	"::1",
	"[::1]",
	"metadata.google.internal",
]);

/**
 * Validates that an outbound webhook URL is safe from SSRF against loopback,
 * link-local metadata services, and private RFC1918 networks.
 */
export function isSafeExternalUrl(rawUrl: string): {
	ok: boolean;
	reason?: string;
} {
	let parsed: URL;
	try {
		parsed = new URL(rawUrl);
	} catch {
		return { ok: false, reason: "Invalid URL format." };
	}

	const isProd = process.env.NODE_ENV === "production";
	if (isProd && parsed.protocol !== "https:") {
		return {
			ok: false,
			reason: "Webhook URLs must use https:// in production.",
		};
	}
	if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
		return { ok: false, reason: "Only http/https webhook URLs are allowed." };
	}

	const host = parsed.hostname.toLowerCase();
	if (
		BLOCKED_HOSTS.has(host) ||
		host.endsWith(".local") ||
		host.endsWith(".internal") ||
		host.startsWith("fc") ||
		host.startsWith("fd") ||
		host.startsWith("fe80:")
	) {
		return {
			ok: false,
			reason: "Private or loopback webhook hosts are not permitted.",
		};
	}

	if (PRIVATE_IPV4_PATTERNS.some((re) => re.test(host))) {
		return {
			ok: false,
			reason: "Private IPv4 webhook targets are not permitted.",
		};
	}

	return { ok: true };
}
