# Architectural Decision Records (ADRs)

This document captures the key architectural and product decisions behind **ReimburseX** and why each trade-off was chosen.

---

## ADR-01: "Zero AI Inside" via Streamable HTTP MCP

- **Context**: Embedding OpenAI or Anthropic SDKs directly into a SaaS backend introduces variable token costs per user, API key management, and vendor lock-in.
- **Decision**: Ship **zero AI SDKs** inside ReimburseX. Instead, expose a stateless **Streamable HTTP MCP server** at `/api/mcp` with 9 typed tools and HMAC-SHA256 bearer authentication.
- **Consequences**:
  - **₹0 AI inference cost** on ReimburseX servers—making SaaS unit economics ~90% gross margin.
  - Works seamlessly across **Claude Desktop**, **Claude Web**, **Cursor**, **ChatGPT**, and **Antigravity**.
  - Business rules (RBAC, INR policy rates, banking snapshots) remain strictly enforced on the backend regardless of which AI client calls the tool.

---

## ADR-02: Multi-Organization Clubs + Cost Center Groups (VVIET Model)

![VVIET Multi-Club RBAC & Cost Centers](./diagrams/vviet-multi-tenant.svg)

- **Context**: College ecosystems like **VVIET Mysuru** have independent clubs (**Vistara**, **Gravviety**, **GDGoC VVIET**) with distinct budgets and student coordinators, overseen by shared college administrators (**Chairman** and **Treasurer**).
- **Decision**: Model each club as an isolated **Organization** with shared `owner` (Chairman) and `admin` (Treasurer) memberships, and use **Cost Center Groups** + **Cost Centers** inside each club to track event-level budgets.
- **Consequences**:
  - Students in one club cannot see or accidentally file into another club's budget.
  - The Chairman and Treasurer switch between all 3 clubs in one click via the organization switcher.

---

## ADR-03: Field-Level AES-256-GCM Encryption + Immutable `ReportBankingSnapshot`

- **Context**: Indian UPI IDs and Bank Account / IFSC numbers are sensitive PII, and users may update their payout details after submitting a claim.
- **Decision**: Encrypt `BankingDetails.iban` and `BankingDetails.fullName` at the application layer using AES-256-GCM (`SECRET_ENCRYPTION_KEY`), and copy the ciphertext into an immutable `ReportBankingSnapshot` row when a report transitions to `PENDING_APPROVAL`.
- **Consequences**:
  - Database dumps never expose plaintext banking/UPI details.
  - Financial audit trails and PDF exports always reflect the exact account active at submission time.

---

## ADR-04: Authenticated S3 Proxy (`/api/attachments/[id]`) for Preview & Download

- **Context**: Direct browser redirects to presigned S3 URLs can fail due to CORS policies or force-download headers when reviewers simply want to inspect a GST bill.
- **Decision**: Add `GET /api/attachments/[id]` in Next.js App Router, which authenticates the session, checks `attachmentPolicy.authorize("read")`, and streams the object from Neon S3 with `Content-Disposition: inline` (for the in-app **Preview** modal) or `attachment` (when `?download=1`).
- **Consequences**:
  - Zero CORS issues across browsers.
  - Reviewers can inspect IndianOil petrol bills, restaurant receipts, and GST invoices inline without leaving the review page.

---

## ADR-05: Dedicated Hono + PDFKit Sidecar (`apps/api`)

- **Context**: Generating multi-page PDFs with `pdfkit` inside Next.js serverless bundles increases cold-start size and risks bundling native font issues.
- **Decision**: Isolate PDF generation in a lightweight Hono service (`apps/api`) deployed on Railway, authenticated via a shared `INTERNAL_API_SECRET`.
- **Consequences**:
  - Keeps the Vercel frontend bundle lean and fast.
  - Allows independent scaling of PDF rendering.
