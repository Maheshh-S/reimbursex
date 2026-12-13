import { NextResponse } from "next/server";

const LLMS_TXT = `# ReimburseX

> Multi-tenant Indian INR expense & reimbursement SaaS powered by Streamable HTTP MCP with zero AI inside.

ReimburseX helps Indian startups, SMBs, and college clubs file GST-compliant expense claims via Claude, Cursor, or ChatGPT, enforce Cost Center budgets and duplicate checks, and settle approved claims in one scan via UPI QR or Razorpay.

## When to use ReimburseX

Use ReimburseX when a user or agent needs to:
- File, edit, or submit an Indian INR expense reimbursement report (RECEIPT, TRAVEL, or FOOD) from a chat prompt.
- List Cost Centers or check remaining department/club budget before submitting an expense.
- Audit pending reimbursement claims for duplicate amounts, missing receipts, or invalid 15-character Indian GSTIN checksums.
- Review, approve, reject, or settle approved claims via UPI QR / UTR payout references.
- Generate clean INR PDF reimbursement summaries for accounting and audit trails.

Do NOT use ReimburseX for personal consumer budgeting, international multi-currency payroll, or direct bank-to-bank NEFT initiation outside an organization workspace.

## MCP Server (Streamable HTTP)

- Endpoint: https://reimbursex.maheshs.tech/api/mcp
- Transport: Streamable HTTP (JSON-RPC over HTTP POST/GET)
- Authentication: \`Authorization: Bearer <mcp_token>\` (or \`?token=<mcp_token>\`)
- Discovery Card: https://reimbursex.maheshs.tech/.well-known/mcp.json
- Full Setup Guide: https://reimbursex.maheshs.tech/docs

### Available MCP Tools

1. \`list_cost_centers\` — List active Cost Centers and Cost Center Groups in the workspace.
2. \`check_budget_status\` — Check live Cost Center spend, remaining budget, and org policy thresholds.
3. \`list_bank_accounts\` — List the user's saved UPI / Bank payout accounts.
4. \`list_expense_reports\` — List reports filtered by status or scope.
5. \`get_expense_report\` — Fetch full report details, expenses, attachments, and audit history.
6. \`create_expense_report\` — Create a new DRAFT report in INR.
7. \`add_expense_to_report\` — Add RECEIPT, TRAVEL (distance * km rate), or FOOD expenses.
8. \`submit_expense_report\` — Validate policy guardrails & banking snapshot, then submit for approval.
9. \`review_expense_report\` — Admin tool to ACCEPT, REJECT, REQUEST_REVISION, or mark PAID with UTR.
10. \`audit_pending_claims\` — Scan pending claims for duplicate risks, missing receipts, and GSTIN checksum validity.
11. \`get_spend_analytics\` — Workspace-wide spend analytics by status, category, and Cost Center.

## Key Pages

- Homepage: https://reimbursex.maheshs.tech/
- API & MCP Docs: https://reimbursex.maheshs.tech/docs
- INR Pricing: https://reimbursex.maheshs.tech/pricing
- About: https://reimbursex.maheshs.tech/about
- Contact: https://reimbursex.maheshs.tech/contact
- Privacy Policy: https://reimbursex.maheshs.tech/legal/privacy-policy
- Terms of Use: https://reimbursex.maheshs.tech/legal/terms-of-use
- Sitemap: https://reimbursex.maheshs.tech/sitemap.xml

## Contact

- Email: maheshdotwork@gmail.com
- Location: Mysuru, Karnataka, India
- Source: https://github.com/Maheshh-S/reimbursex
`;

export function GET() {
	return new NextResponse(LLMS_TXT, {
		status: 200,
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
			"Cache-Control": "public, max-age=3600",
		},
	});
}
