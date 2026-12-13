import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { resolveMcpAuth } from "@/server/mcp/auth";
import { createReimburseXMcpServer } from "@/server/mcp/server";
import { checkMcpRateLimit } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

const CORS_HEADERS: Record<string, string> = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
	"Access-Control-Allow-Headers":
		"Content-Type, Authorization, mcp-session-id, mcp-protocol-version, Last-Event-ID",
	"Access-Control-Expose-Headers": "mcp-session-id, mcp-protocol-version",
};

function withCors(res: Response): Response {
	const headers = new Headers(res.headers);
	for (const [k, v] of Object.entries(CORS_HEADERS)) {
		headers.set(k, v);
	}
	return new Response(res.body, {
		status: res.status,
		statusText: res.statusText,
		headers,
	});
}

async function handleMcpRequest(req: Request): Promise<Response> {
	const auth = await resolveMcpAuth(req);
	if (!auth) {
		const origin = new URL(req.url).origin;
		const baseUrl = process.env.BETTER_AUTH_URL ?? origin;
		return withCors(
			Response.json(
				{
					jsonrpc: "2.0",
					error: {
						code: -32001,
						message:
							"Unauthorized. Authorize via OAuth 2.1 or pass Authorization: Bearer <token>.",
					},
					id: null,
				},
				{
					status: 401,
					headers: {
						"WWW-Authenticate": `Bearer resource_metadata="${baseUrl}/.well-known/oauth-protected-resource"`,
					},
				},
			),
		);
	}

	const rateLimitKey = `${auth.organizationId}:${auth.userId}`;
	const rl = await checkMcpRateLimit(rateLimitKey);
	if (!rl.allowed) {
		return withCors(
			Response.json(
				{
					jsonrpc: "2.0",
					error: {
						code: -32029,
						message: "Rate limit exceeded (60 requests/min). Try again shortly.",
					},
					id: null,
				},
				{
					status: 429,
					headers: {
						...(rl.limit !== undefined
							? { "X-RateLimit-Limit": String(rl.limit) }
							: {}),
						...(rl.remaining !== undefined
							? { "X-RateLimit-Remaining": String(rl.remaining) }
							: {}),
					},
				},
			),
		);
	}

	const transport = new WebStandardStreamableHTTPServerTransport({
		sessionIdGenerator: undefined,
	});
	const server = createReimburseXMcpServer(auth);
	await server.connect(transport);

	const res = await transport.handleRequest(req);
	return withCors(res);
}

export function OPTIONS() {
	return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: Request) {
	return handleMcpRequest(req);
}

export async function POST(req: Request) {
	return handleMcpRequest(req);
}

export async function DELETE(req: Request) {
	return handleMcpRequest(req);
}
