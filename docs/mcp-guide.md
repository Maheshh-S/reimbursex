# Model Context Protocol (MCP) Guide — Zero AI Inside

> **Live Public Demo MCP URL:** `https://reimbursex.maheshs.tech/api/mcp?token=demo`

ReimburseX is built on a **"Zero AI Inside"** architecture: the application contains **zero LLM SDKs and zero AI API keys**. All natural-language reasoning, receipt reading, categorization, and policy math run on **the user's own AI subscription** (Claude, ChatGPT, Cursor, or Antigravity) via **Streamable HTTP MCP**.

---

## How It Works

![Zero AI Inside MCP Flow](./diagrams/mcp-zero-ai-flow.svg)

1. **User Prompts Their AI Client**: e.g. *"I spent ₹2,450 on snacks and workshop handouts for our VVIET x Volopay Fintech session."*
2. **AI Client Reasons Locally/Cloud**: Claude reads the prompt (or uploaded receipt image) using the user's own Claude plan—**₹0 inference cost** to ReimburseX.
3. **MCP Tool Execution (`/api/mcp`)**: Claude invokes ReimburseX's Streamable HTTP MCP tools to inspect active cost centers, fetch the user's saved UPI ID, create the report, and submit it.
4. **Live Persistence & Settlement**: The report lands immediately in Neon PostgreSQL and appears in the ReimburseX dashboard for Chairman/Treasurer approval and UPI QR payout.

---

## Authentication Model

Implemented in [`apps/web/src/server/mcp/auth.ts`](../apps/web/src/server/mcp/auth.ts):

| Mode | Format | Use Case |
| :--- | :--- | :--- |
| **Personal HMAC Bearer Token** | `Authorization: Bearer rx_<payload>.<sig>` or `?token=rx_...` | Scoped to a logged-in user's `userId` and active `organizationId`, signed with `BETTER_AUTH_SECRET` using HMAC-SHA256. Generated on `/mcp`. |
| **Public Demo Token** | `?token=demo` or `Authorization: Bearer demo` | Bound to `demo@maheshs.site` in the active demo workspace for instant evaluation by reviewers and judges. |

---

## Available MCP Tools (9 Tools)

Implemented in [`apps/web/src/server/mcp/server.ts`](../apps/web/src/server/mcp/server.ts):

| Tool | Access | Description |
| :--- | :--- | :--- |
| `list_cost_centers` | `READ` | Returns active cost centers (e.g., `GDG-HCK`, `VST-STG`) and INR policy rates (`₹12/km`, `₹800/day` meal allowance). |
| `list_bank_accounts` | `READ` | Lists the user's saved Indian UPI IDs and Bank Account / IFSC payout methods. |
| `list_expense_reports` | `READ` | Lists organization expense reports with optional status/owner filters and INR totals. |
| `get_expense_report` | `READ` | Fetches full itemized expenses, dates, and status for a specific report. |
| `create_expense_report` | `WRITE` | Creates a new INR expense report with itemized `RECEIPT`, `TRAVEL`, or `FOOD` entries. |
| `add_expense_to_report` | `WRITE` | Appends an expense item to an existing `DRAFT` or `NEEDS_REVISION` report. |
| `submit_expense_report` | `WRITE` | Submits a `DRAFT` report to `PENDING_APPROVAL` and snapshots banking/UPI details. |
| `review_expense_report` | `ADMIN` | Approves (`ACCEPTED`), requests revision (`NEEDS_REVISION`), rejects (`REJECTED`), or marks paid (`PAID`). |
| `get_spend_analytics` | `ADMIN` | Computes organization spend breakdown in INR (`₹`) by cost center and expense type. |

---

## Connecting Clients

### Claude Desktop / Claude Web (Custom Connector)
1. Open **Claude → Settings → Connectors → Add custom connector**.
2. Paste `https://reimbursex.maheshs.tech/api/mcp?token=demo` (or your personal URL from `/mcp`).
3. Select **No sign-in** (the token is in the URL) and click **Add**.

### Cursor / `claude_desktop_config.json`
```json
{
  "mcpServers": {
    "reimbursex": {
      "url": "https://reimbursex.maheshs.tech/api/mcp",
      "headers": {
        "Authorization": "Bearer <YOUR_TOKEN_FROM_/mcp>"
      }
    }
  }
}
```

### Antigravity (`~/.gemini/antigravity/mcp_config.json`)
```json
{
  "mcpServers": {
    "reimbursex": {
      "serverUrl": "https://reimbursex.maheshs.tech/api/mcp?token=demo"
    }
  }
}
```
