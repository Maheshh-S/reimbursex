import type { Metadata } from "next";
import Link from "next/link";
import { MarketingNavbar } from "@/components/marketing-landing";

export const metadata: Metadata = {
	title: "ReimburseX API & MCP Server Documentation",
	description:
		"Official developer documentation for the ReimburseX Streamable HTTP MCP server (/api/mcp), OAuth 2.1 browser authorization, REST API v1, and all 13 expense, pre-spend & finance audit tools.",
	alternates: { canonical: "/docs" },
};

const MCP_TOOLS = [
	{
		name: "list_cost_centers",
		desc: "List active Cost Centers and Cost Center Groups in your organization.",
	},
	{
		name: "check_budget_status",
		desc:
			"Inspect live Cost Center spend, remaining budget, and org receipt policy thresholds.",
	},
	{
		name: "list_bank_accounts",
		desc: "List saved UPI / Bank payout destinations for the authenticated user.",
	},
	{
		name: "list_expense_reports",
		desc: "Filter and list expense reports by status or workspace scope.",
	},
	{
		name: "get_expense_report",
		desc:
			"Fetch full report details, itemized expenses, attachments, and audit events.",
	},
	{
		name: "create_expense_report",
		desc:
			"Create a new DRAFT expense report assigned to a Cost Center and payout account.",
	},
	{
		name: "add_expense_to_report",
		desc:
			"Add RECEIPT, TRAVEL (distance * km rate), or FOOD items to a draft report.",
	},
	{
		name: "submit_expense_report",
		desc:
			"Validate policy guardrails and snapshot banking details for admin review.",
	},
	{
		name: "review_expense_report",
		desc:
			"Admin-only tool to ACCEPT, REJECT, REQUEST_REVISION, or mark PAID with UTR.",
	},
	{
		name: "audit_pending_claims",
		desc:
			"Scan pending reports for duplicates, missing receipts, and GSTIN checksum validity.",
	},
	{
		name: "get_spend_analytics",
		desc:
			"Aggregate workspace spend by status, expense category, and Cost Center.",
	},
	{
		name: "request_pre_spend",
		desc:
			"Submit a pre-spend or travel budget approval request before incurring an expense.",
	},
	{
		name: "review_pre_spend",
		desc:
			"Admin-only tool to approve or reject PENDING pre-spend budget requests.",
	},
];

export default function DocsPage() {
	return (
		<div className="min-h-screen bg-background text-foreground">
			<MarketingNavbar />
			<main className="mx-auto max-w-4xl space-y-10 px-6 py-16">
				<header className="space-y-3">
					<h1 className="font-bold text-3xl tracking-tight sm:text-4xl">
						ReimburseX API &amp; MCP Server Documentation
					</h1>
					<p className="text-base text-muted-foreground leading-relaxed">
						Connect Claude Desktop, Cursor, ChatGPT, or custom agents to ReimburseX
						using our Streamable HTTP Model Context Protocol (MCP) server.
					</p>
				</header>

				<section className="space-y-3 rounded-xl border bg-card p-6">
					<h2 className="font-semibold text-lg">Endpoint &amp; Authentication</h2>
					<ul className="space-y-1.5 text-muted-foreground text-sm">
						<li>
							<strong className="text-foreground">MCP Endpoint:</strong>{" "}
							<code className="font-mono text-xs">
								https://reimbursex.maheshs.tech/api/mcp
							</code>
						</li>
						<li>
							<strong className="text-foreground">Discovery Card:</strong>{" "}
							<a className="underline" href="/.well-known/mcp.json">
								/.well-known/mcp.json
							</a>
						</li>
						<li>
							<strong className="text-foreground">
								Universal Browser Device Auth (Recommended for Agents):
							</strong>{" "}
							<code className="font-mono text-xs">POST /api/mcp/connect/start</code> →
							user signs in at{" "}
							<code className="font-mono text-xs">/mcp/connect?code=...</code> → agent
							polls{" "}
							<code className="font-mono text-xs">GET /api/mcp/connect/poll</code>
						</li>
						<li>
							<strong className="text-foreground">OAuth 2.1 Discovery:</strong>{" "}
							<a className="underline" href="/.well-known/oauth-protected-resource">
								/.well-known/oauth-protected-resource
							</a>{" "}
							(opens <code className="font-mono text-xs">/mcp/authorize</code> in
							browser)
						</li>
						<li>
							<strong className="text-foreground">Public REST API v1:</strong>{" "}
							<code className="font-mono text-xs">GET /api/v1/reports</code> (Bearer{" "}
							<code className="font-mono text-xs">rx_live_...</code>)
						</li>
						<li>
							<strong className="text-foreground">Header:</strong>{" "}
							<code className="font-mono text-xs">
								Authorization: Bearer &lt;your_mcp_token&gt;
							</code>
						</li>
					</ul>
					<pre className="mt-3 overflow-x-auto rounded-lg bg-muted p-4 font-mono text-xs">
						{`curl -X POST https://reimbursex.maheshs.tech/api/mcp \\
  -H "Authorization: Bearer <your_mcp_token>" \\
  -H "Content-Type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`}
					</pre>
				</section>

				<section className="space-y-4">
					<h2 className="font-semibold text-xl">Available MCP Tools (13)</h2>
					<div className="grid gap-3 sm:grid-cols-2">
						{MCP_TOOLS.map((tool) => (
							<div className="rounded-xl border bg-card p-4" key={tool.name}>
								<code className="font-mono font-semibold text-foreground text-xs">
									{tool.name}
								</code>
								<p className="mt-1 text-muted-foreground text-xs leading-relaxed">
									{tool.desc}
								</p>
							</div>
						))}
					</div>
				</section>

				<section className="flex flex-wrap gap-4 text-sm">
					<Link className="underline" href="/auth">
						Get Your MCP Token in Workspace
					</Link>
					<a className="underline" href="/llms.txt">
						View /llms.txt
					</a>
					<Link className="underline" href="/about">
						About ReimburseX
					</Link>
				</section>
			</main>
		</div>
	);
}
