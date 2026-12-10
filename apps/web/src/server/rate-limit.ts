import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

let mcpLimiter: Ratelimit | null | undefined;

function getMcpRateLimiter(): Ratelimit | null {
	if (mcpLimiter !== undefined) return mcpLimiter;

	const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
	const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
	if (!url || !token) {
		mcpLimiter = null;
		return null;
	}

	const redis = new Redis({ url, token });
	mcpLimiter = new Ratelimit({
		redis,
		limiter: Ratelimit.slidingWindow(60, "1 m"),
		analytics: true,
		prefix: "reimbursex:mcp",
	});
	return mcpLimiter;
}

/**
 * Enforces Upstash Redis sliding-window rate limiting (60 req/min) for MCP
 * requests, degrading gracefully when UPSTASH_REDIS_REST_* are unset.
 */
export async function checkMcpRateLimit(identifier: string): Promise<{
	allowed: boolean;
	limit?: number;
	remaining?: number;
	reset?: number;
}> {
	const limiter = getMcpRateLimiter();
	if (!limiter) return { allowed: true };

	try {
		const res = await limiter.limit(identifier);
		return {
			allowed: res.success,
			limit: res.limit,
			remaining: res.remaining,
			reset: res.reset,
		};
	} catch {
		// Fail open on transient Redis network errors so valid MCP calls succeed
		return { allowed: true };
	}
}
