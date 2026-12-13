import { NextResponse } from "next/server";

export function GET() {
	const baseUrl =
		process.env.BETTER_AUTH_URL ?? "https://reimbursex.maheshs.tech";

	return NextResponse.json(
		{
			name: "ReimburseX MCP Server",
			description:
				"Streamable HTTP Model Context Protocol server for Indian INR expense & reimbursement management.",
			version: "1.0.0",
			transport: "streamable-http",
			endpoint: `${baseUrl}/api/mcp`,
			documentation: `${baseUrl}/docs`,
			llmsTxt: `${baseUrl}/llms.txt`,
			authentication: {
				type: "bearer",
				header: "Authorization: Bearer <token>",
				queryParam: "token",
			},
			capabilities: {
				tools: [
					"list_cost_centers",
					"check_budget_status",
					"list_bank_accounts",
					"list_expense_reports",
					"get_expense_report",
					"create_expense_report",
					"add_expense_to_report",
					"submit_expense_report",
					"review_expense_report",
					"audit_pending_claims",
					"get_spend_analytics",
				],
			},
		},
		{
			headers: {
				"Cache-Control": "public, max-age=3600",
			},
		},
	);
}
