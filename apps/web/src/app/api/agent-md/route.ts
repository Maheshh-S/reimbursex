import { NextResponse } from "next/server";

const BASE_URL = "https://reimbursex.maheshs.tech";

const MARKDOWN_PAGES: Record<string, string> = {
	"/": `# ReimburseX — Indian INR Expense & Reimbursement SaaS on Claude MCP

> Indian expense reimbursements that run on Claude, with zero AI inside.

ReimburseX is a multi-tenant Indian INR expense & reimbursement SaaS built for startups, SMBs, and college clubs. Employees and students prompt Claude, Cursor, or ChatGPT via Streamable HTTP MCP to file claims; finance teams verify GST receipts, enforce Cost Center budgets, and settle in one scan via UPI QR.

## Core Capabilities

- **MCP-Native Filing (\`/api/mcp\`)**: 11 typed Streamable HTTP tools with HMAC-SHA256 bearer auth.
- **Automated Finance Guardrails**: Duplicate claim detection, 15-character Mod-36 GSTIN checksum validation, receipt-required thresholds, and Cost Center budget caps.
- **Instant UPI QR & UTR Settlement**: One-click approval, bulk settlement, Razorpay test payout simulation, and INR PDF exports.
- **Security**: AES-256-GCM encrypted UPI/IFSC payout data, immutable submission-time banking snapshots, and authenticated S3 receipt proxy.

## Links

- [API & MCP Documentation](${BASE_URL}/docs)
- [INR Pricing](${BASE_URL}/pricing)
- [About ReimburseX](${BASE_URL}/about)
- [Contact](${BASE_URL}/contact)
- [llms.txt](${BASE_URL}/llms.txt)
`,
	"/welcome": `# ReimburseX — Welcome

See the full product overview at ${BASE_URL}/ and developer docs at ${BASE_URL}/docs.
`,
	"/pricing": `# ReimburseX INR Pricing

Simple seat-based INR pricing with zero AI token markup — bring your own Claude, Cursor, or ChatGPT subscription.

- **Campus / Beta**: ₹0/month (Up to 10 members, unlimited INR reports, S3 receipts, UPI QR, \`/api/mcp\`)
- **Starter Team**: ₹2,999/month (Up to 25 members, GSTIN & duplicate guardrails, Slack/Discord webhooks, CSV & PDF exports)
- **Growth / Enterprise**: ₹9,999/month (Unlimited members, multi-org admin console, SSO-ready, priority support)

Start free at ${BASE_URL}/auth.
`,
	"/about": `# About ReimburseX

ReimburseX is built in Mysuru, Karnataka, India to eliminate manual spreadsheet chasing for Indian organizations, campus clubs, and growing teams.

## Architecture Principles

1. **Zero Server-Side AI Cost**: Instead of embedding expensive LLM wrappers inside the SaaS, ReimburseX exposes a typed Streamable HTTP MCP server at \`${BASE_URL}/api/mcp\`.
2. **India-First Compliance**: Native INR (₹) formatting, 15-character GSTIN Mod-36 checksum validation, UPI QR settlement, and Tally/Zoho-ready exports.
3. **Production Security**: AES-256-GCM field encryption for banking details, HMAC-SHA256 signed MCP tokens, and strict multi-tenant RBAC.

Contact: maheshdotwork@gmail.com | Source: https://github.com/Maheshh-S/reimbursex
`,
	"/contact": `# Contact ReimburseX

- **Support & Onboarding Email**: maheshdotwork@gmail.com
- **Location**: Mysuru, Karnataka, India
- **GitHub**: https://github.com/Maheshh-S/reimbursex
- **Live App**: ${BASE_URL}
- **MCP Endpoint**: ${BASE_URL}/api/mcp
`,
	"/docs": `# ReimburseX API & MCP Server Documentation

Connect Claude Desktop, Cursor, or any MCP-compatible client to ReimburseX via Streamable HTTP.

## Endpoint & Authentication

- **MCP URL**: \`${BASE_URL}/api/mcp\`
- **Discovery**: \`${BASE_URL}/.well-known/mcp.json\`
- **Header**: \`Authorization: Bearer <your_mcp_token>\`

## Quick Start (curl)

\`\`\`bash
curl -X POST ${BASE_URL}/api/mcp \\
  -H "Authorization: Bearer <your_mcp_token>" \\
  -H "Content-Type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
\`\`\`

See \`${BASE_URL}/llms.txt\` for the complete list of 11 MCP tools and when-to-use guidance.
`,
};

export function GET(req: Request) {
	const { searchParams } = new URL(req.url);
	const path = searchParams.get("path") ?? "/";
	const isNotFound = searchParams.get("notFound") === "1";

	if (isNotFound) {
		const body = `# 404 — Page Not Found

The requested path \`${path}\` does not exist on ReimburseX.

Explore these resources instead:
- [Homepage](${BASE_URL}/)
- [API & MCP Docs](${BASE_URL}/docs)
- [llms.txt](${BASE_URL}/llms.txt)
- [Sitemap](${BASE_URL}/sitemap.xml)
`;
		return new NextResponse(body, {
			status: 404,
			headers: {
				"Content-Type": "text/markdown; charset=utf-8",
				Vary: "Accept",
			},
		});
	}

	const normalized = path.startsWith("/legal/")
		? `# ReimburseX Legal Document (${path})\n\nRead the full legal document in HTML at ${BASE_URL}${path}, or inspect ${BASE_URL}/llms.txt.\n`
		: (MARKDOWN_PAGES[path] ?? MARKDOWN_PAGES["/"]);

	return new NextResponse(normalized, {
		status: 200,
		headers: {
			"Content-Type": "text/markdown; charset=utf-8",
			Vary: "Accept",
			"Cache-Control": "public, max-age=300",
		},
	});
}
