# System Architecture

> **Live Production:** [reimbursex.maheshs.tech](https://reimbursex.maheshs.tech/) • **PDF API Sidecar:** Railway • **Database & Storage:** Neon PostgreSQL + Neon S3

ReimburseX is a multi-tenant Indian expense & reimbursement platform engineered as a Turborepo monorepo. It separates the **Next.js 16 web & MCP runtime** (deployed on Vercel) from the **Hono PDF rendering sidecar** (deployed on Railway), backed by **Neon PostgreSQL** and **Neon S3 Object Storage**.

---

## High-Level Architecture

![ReimburseX System Architecture](./diagrams/system-architecture.svg)

---

## Core Components

| Layer | Technology | Responsibility | Source |
| :--- | :--- | :--- | :--- |
| **Web & API Gateway** | Next.js 16 (App Router), React 19, tRPC v11 | SSR pages, optimistic route skeletons (`loading.tsx`), tRPC mutations/queries, and Better Auth session handling | [`apps/web`](../apps/web) |
| **Remote MCP Server** | `@modelcontextprotocol/sdk` (Streamable HTTP) | Exposes 9 typed reimbursement tools over `/api/mcp` with zero embedded AI SDKs | [`apps/web/src/app/api/mcp/route.ts`](../apps/web/src/app/api/mcp/route.ts) |
| **PDF Sidecar Service** | Hono + PDFKit | Generates formatted INR (`₹`) expense report PDFs over an authenticated internal API (`INTERNAL_API_SECRET`) | [`apps/api`](../apps/api) |
| **Database & ORM** | Neon PostgreSQL + Prisma 7 | Multi-tenant schema (`Organization`, `Member`, `CostUnitGroup`, `CostUnit`, `Report`, `Expense`, `Attachment`, `AuditEvent`) | [`packages/db`](../packages/db) |
| **Object Storage** | Neon S3 (`@aws-sdk/client-s3`) | Stores uploaded Indian GST invoices & petrol/restaurant bills under `attachment/{orgId}/{uuid}.{ext}` | [`apps/web/src/server/storage`](../apps/web/src/server/storage) |
| **Field Encryption** | AES-256-GCM (`@reimbursex/encryption`) | Encrypts sensitive Indian UPI IDs and Bank Account / IFSC strings at rest | [`packages/encryption`](../packages/encryption) |
| **Transactional Email** | Resend + React Email | Sends Magic Link sign-in emails, club invitations, and status notifications | [`packages/email`](../packages/email) |

---

## Expense Report Lifecycle & Data Integrity

![Expense Report Lifecycle](./diagrams/report-lifecycle.svg)

1. **Drafting (`DRAFT`)**: Students or employees attach itemized `RECEIPT`, `TRAVEL` (auto-calculated at `₹12/km`), or `FOOD` (daily meal allowance) entries and upload bill images directly to Neon S3.
2. **Submission (`PENDING_APPROVAL`)**: On submit, ReimburseX copies the user's decrypted/encrypted payout method into an **immutable `ReportBankingSnapshot`**. Even if the user later edits or deletes their bank/UPI details, finalized reports and PDF exports remain auditable.
3. **Review (`ACCEPTED` / `NEEDS_REVISION` / `REJECTED`)**: Organization admins (e.g., College Chairman or Treasurer) inspect itemized costs and preview uploaded GST bills inline via the authenticated proxy `GET /api/attachments/[id]`.
4. **Settlement (`PAID`)**: Marking a report as `ACCEPTED` or `PAID` generates an instant **UPI QR code** (`upi://pay?...`) for one-scan Indian settlement and records an `AuditEvent` timestamp.

---

## Security & Performance Highlights

- **Request-Scoped Session Deduplication**: `getCurrentSession()` uses React `cache()` so nested Server Component layouts (`(app)/layout.tsx` and `(app)/admin/layout.tsx`) share a single Better Auth lookup per request.
- **Authenticated Attachment Proxy**: `GET /api/attachments/[id]` verifies session, active organization membership, and `attachmentPolicy.authorize("read")` before streaming files from Neon S3—preventing cross-tenant leaks and browser CORS failures.
- **Zero-Trust Banking Storage**: All `BankingDetails.iban` (UPI ID / Bank Account + IFSC) and `fullName` columns are encrypted with AES-256-GCM (`SECRET_ENCRYPTION_KEY`) before hitting PostgreSQL.

---

> **Related Docs:** [MCP Integration Guide](./mcp-guide.md) • [Architectural Decisions (ADRs)](./decisions.md) • [Future Plans & Optional Env](./future-plans.md)
