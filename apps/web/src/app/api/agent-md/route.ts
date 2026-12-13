import { NextResponse } from "next/server";

const BASE_URL = "https://reimbursex.maheshs.tech";

const MARKDOWN_PAGES: Record<string, string> = {
	"/": `# ReimburseX — Global Multi-Currency Expense & Reimbursement SaaS on Claude MCP

> Expense reimbursements that run on Claude, Cursor, and ChatGPT — with zero AI inside.

ReimburseX is a multi-tenant, multi-currency expense & reimbursement SaaS built for companies, startups, universities, nonprofits, and distributed teams worldwide. Employees and members prompt their own AI assistant via Streamable HTTP MCP to file claims; finance teams verify receipts, enforce Cost Center budgets, convert 30+ currencies with live ECB/FX rates, and settle globally or via instant UPI QR in India.

## Core Capabilities

- **MCP-Native Filing (\`/api/mcp\`)**: 11 typed Streamable HTTP tools with HMAC-SHA256 bearer auth.
- **Multi-Currency & 7 Languages**: Live Upstash-cached FX conversion (INR, USD, EUR, GBP, AED, SGD, JPY, AUD, CAD) and full i18n across English, Hindi, German, Spanish, French, Japanese, and Arabic (RTL).
- **Automated Finance Guardrails**: Duplicate claim detection, 15-character Mod-36 GSTIN checksum validation, receipt-required thresholds, self-approval blocks, and Cost Center budget caps.
- **Instant Settlement & Audit Links**: One-click approval, bulk settlement, UPI QR & Razorpay payout tracking, PDF/CSV exports, and HMAC-signed shareable audit links (\`/r/[token]\`).
- **Security**: AES-256-GCM encrypted payout data, immutable submission-time banking snapshots, and authenticated S3 receipt proxy.

## Links

- [API & MCP Documentation](${BASE_URL}/docs)
- [Pricing](${BASE_URL}/pricing)
- [About ReimburseX](${BASE_URL}/about)
- [Contact](${BASE_URL}/contact)
- [llms.txt](${BASE_URL}/llms.txt)
`,
	"/welcome": `# ReimburseX — Welcome

See the full product overview at ${BASE_URL}/ and developer docs at ${BASE_URL}/docs.
`,
	"/pricing": `# ReimburseX Pricing

Simple seat-based pricing with zero AI token markup — bring your own Claude, Cursor, or ChatGPT subscription.

- **Campus / Beta**: ₹0/month (Up to 10 members, unlimited reports, S3 receipts, UPI QR, \`/api/mcp\`)
- **Starter**: ₹999/month (Up to 10 seats, Cost Center budget caps, duplicate & 15-char GSTIN guard, Slack & Discord webhooks)
- **Growth**: ₹2,499/month (Up to 25 seats, Domain Auto-Join, UTR & Razorpay payout tracking, PDFKit & CSV exports)
- **Scale**: ₹6,999/month (Up to 100 seats, Upstash Redis rate-limited MCP, AES-256-GCM banking snapshots, priority SLA)

Start free at ${BASE_URL}/auth.
`,
	"/about": `# About ReimburseX

ReimburseX is built in Mysuru, Karnataka, India to eliminate manual spreadsheet chasing for global startups, universities, nonprofits, and distributed teams.

## Architecture Principles

1. **Zero Server-Side AI Cost**: Instead of embedding expensive LLM wrappers inside the SaaS, ReimburseX exposes a typed Streamable HTTP MCP server at \`${BASE_URL}/api/mcp\`.
2. **Global Multi-Currency + India-First Compliance**: Live ECB/FX conversion across 30+ currencies, 7-language UI (including Arabic RTL), plus native INR (₹), 15-character GSTIN Mod-36 checksum validation, and UPI QR settlement.
3. **Production Security**: AES-256-GCM field encryption for banking details, HMAC-SHA256 signed MCP & audit-link tokens, and strict multi-tenant RBAC.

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
- **Agent Card**: \`${BASE_URL}/.well-known/agent-card.json\`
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
