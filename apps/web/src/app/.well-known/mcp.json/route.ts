import { NextResponse } from "next/server";

export function GET() {
	const baseUrl =
		process.env.BETTER_AUTH_URL ?? "https://reimbursex.maheshs.tech";

	return NextResponse.json(
		{
			name: "ReimburseX MCP Server",
			description:
				"Streamable HTTP Model Context Protocol server for global multi-currency expense & reimbursement management with zero server-side AI.",
			version: "2.0.0",
			transport: "streamable-http",
			endpoint: `${baseUrl}/api/mcp`,
			documentation: `${baseUrl}/docs`,
			llmsTxt: `${baseUrl}/llms.txt`,
			agentCard: `${baseUrl}/.well-known/agent-card.json`,
			authentication: {
				type: "bearer",
				header: "Authorization: Bearer <token>",
				queryParam: "token",
			},
			capabilities: {
				currencies: ["INR", "USD", "EUR", "GBP", "AED", "SGD", "JPY", "AUD", "CAD"],
				locales: ["en", "hi", "de", "es", "fr", "ja", "ar"],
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
					"request_pre_spend",
					"review_pre_spend",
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
