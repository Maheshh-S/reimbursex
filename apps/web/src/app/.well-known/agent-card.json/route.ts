import { NextResponse } from "next/server";

export function GET() {
	const baseUrl =
		process.env.BETTER_AUTH_URL ?? "https://reimbursex.maheshs.tech";

	return NextResponse.json(
		{
			name: "ReimburseX",
			description:
				"Global multi-currency expense & reimbursement SaaS powered by Streamable HTTP MCP with zero server-side AI cost.",
			url: baseUrl,
			version: "2.0.0",
			provider: {
				organization: "ReimburseX",
				email: "maheshdotwork@gmail.com",
				url: baseUrl,
			},
			capabilities: {
				streaming: true,
				pushNotifications: false,
				stateTransitionHistory: true,
			},
			authentication: {
				schemes: ["Bearer"],
			},
			endpoints: {
				mcp: `${baseUrl}/api/mcp`,
				mcpDiscovery: `${baseUrl}/.well-known/mcp.json`,
				llmsTxt: `${baseUrl}/llms.txt`,
				docs: `${baseUrl}/docs`,
			},
			skills: [
				{
					id: "expense-filing",
					name: "File & Submit Multi-Currency Expense Reports",
					description:
						"Create DRAFT reports in 30+ currencies with live FX conversion, attach RECEIPT/TRAVEL/FOOD items, and submit against Cost Center policies.",
				},
				{
					id: "claim-auditing",
					name: "Audit Pending Reimbursement Claims",
					description:
						"Detect duplicate claims, missing receipts, budget overruns, and invalid 15-character Indian GSTIN checksums.",
				},
				{
					id: "claim-settlement",
					name: "Approve & Settle Reimbursements",
					description:
						"Accept, reject, request revision, or settle approved claims with UTR / UPI QR payout references.",
				},
			],
		},
		{
			headers: {
				"Cache-Control": "public, max-age=3600",
			},
		},
	);
}
