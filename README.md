<div align="center">

# ReimburseX

**Multi-Tenant Indian INR (`₹`) Expense & Reimbursement Platform — Built to Run on Claude via MCP, with Zero AI Inside**

[![Live App](https://img.shields.io/badge/Live_App-reimbursex.maheshs.tech-6d28d9?style=for-the-badge)](https://reimbursex.maheshs.tech/)
[![Live MCP](https://img.shields.io/badge/MCP_Server-Streamable_HTTP-059669?style=for-the-badge)](https://reimbursex.maheshs.tech/api/mcp?token=demo)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![Prisma 7](https://img.shields.io/badge/Neon_PostgreSQL-Prisma_7-2D3748?style=for-the-badge&logo=prisma)](https://neon.tech/)

[**Live App**](https://reimbursex.maheshs.tech/) • [**Connect AI (`/mcp`)**](https://reimbursex.maheshs.tech/mcp) • [**Architecture**](./docs/architecture.md) • [**MCP Guide**](./docs/mcp-guide.md) • [**Decisions (ADRs)**](./docs/decisions.md) • [**Timeline**](./docs/timeline.md) • [**Future Plans**](./docs/future-plans.md)

</div>

---

## Overview

**ReimburseX** solves expense management and reimbursement for Indian startups, SMBs, and college clubs (**INR `₹`**, **UPI QR**, **Bank Account / IFSC**, and **GST receipt proofs**).

Instead of embedding expensive LLM APIs inside the backend, ReimburseX exposes a **Streamable HTTP Model Context Protocol (MCP) server** at `/api/mcp`. Users connect their own **Claude, ChatGPT, Cursor, or Antigravity** client—letting AI handle receipt reading, policy math, and cost-center matching while ReimburseX enforces RBAC, encryption, audit trails, and instant UPI settlement at **₹0 server AI cost**.

---

## System Architecture

![ReimburseX System Architecture](./docs/diagrams/system-architecture.svg)

> Deep dive: [docs/architecture.md](./docs/architecture.md) • [docs/decisions.md](./docs/decisions.md)

---

## How "Zero AI Inside" Works (MCP)

![Zero AI Inside — Streamable HTTP MCP Flow](./docs/diagrams/mcp-zero-ai-flow.svg)

| Capability | What Claude / AI Does | What ReimburseX Does |
| :--- | :--- | :--- |
| **Filing** | Reads plain-English prompts or receipt photos, calculates `₹/km` & meal per diem | Validates inputs, enforces org & cost-center rules, persists to Neon PostgreSQL |
| **Security** | Authenticates with user's scoped HMAC Bearer token (`rx_...`) or `?token=demo` | Verifies HMAC-SHA256 signature, isolates tenant data, encrypts UPI/IFSC via AES-256-GCM |
| **Settlement** | Summarizes pending claims & spend analytics for reviewers | Generates immutable `ReportBankingSnapshot`, previews S3 GST bills, renders **UPI QR** & PDF exports |

> Full tool reference & Claude/Cursor/Antigravity setup: [docs/mcp-guide.md](./docs/mcp-guide.md)

---

## Live Multi-Tenant Demo: VVIET College Clubs

ReimburseX ships with a realistic, end-to-end Indian college ecosystem modeling **VVIET Mysuru** across 3 club organizations (plus `ReimburseX India` as a 4th workspace), 2 college-wide administrators (**Chairman** & **Treasurer**), **22 student coordinators**, Cost Center Groups, and **17 real Indian GST/petrol/restaurant receipts** stored in Neon S3.

![VVIET Multi-Club RBAC & Cost Centers](./docs/diagrams/vviet-multi-tenant.svg)

### Live Demo Credentials

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Chairman (Owner)** | `demo@maheshs.site` | `Demo@1234567` | All 3 VVIET clubs + ReimburseX India |
| **Treasurer (Admin)** | `treasurer@vviet.edu.in` | `Treasurer@1234` | Approve, request revision, mark paid across all 3 clubs |
| **Student Member** | `aditya.gdgoc@vviet.edu.in` | `Student@1234` | GDGoC VVIET student coordinator |
| **Public MCP URL** | `https://reimbursex.maheshs.tech/api/mcp?token=demo` | — | Ready to paste into Claude Custom Connectors |

---

## Key Features

- **Expense Reports in INR (`₹`)**: Itemized `RECEIPT`, `TRAVEL` (`₹12/km` configurable), and `FOOD` (daily meal allowance) claims.
- **S3 Receipt Proofs & In-App Preview**: Upload GST invoices & petrol bills to Neon S3; inspect them inline or download via authenticated proxy `GET /api/attachments/[id]`.
- **Approval State Machine & Audit Log**: `DRAFT → PENDING_APPROVAL → NEEDS_REVISION / ACCEPTED / REJECTED → PAID` with immutable `ReportBankingSnapshot` ([see diagram](./docs/diagrams/report-lifecycle.svg)).
- **Encrypted Indian Payouts**: Field-level AES-256-GCM encryption for UPI IDs (`@ybl`, `@oksbi`, `@okicici`) and Bank Account / IFSC, with instant **UPI QR code** generation.
- **PDF & CSV Exports**: Dedicated Hono + PDFKit sidecar (`apps/api`) for clean INR summary PDFs.
- **Dark / Light Theme (`⌘ + D`)**: Built-in `ThemeToggle` and instant route skeletons (`loading.tsx`).

---

## Documentation Index

| Document | Description |
| :--- | :--- |
| [**`docs/architecture.md`**](./docs/architecture.md) | Full-stack topology, database & S3 layout, AES-256-GCM encryption, and Vercel + Railway deployment |
| [**`docs/mcp-guide.md`**](./docs/mcp-guide.md) | Streamable HTTP MCP protocol, HMAC + demo auth, all 9 tools, and Claude/Cursor/Antigravity setup |
| [**`docs/decisions.md`**](./docs/decisions.md) | Architectural Decision Records (ADRs 01–05) explaining key technical & product choices |
| [**`docs/timeline.md`**](./docs/timeline.md) | Chronological build & evolution milestones from foundation to production |
| [**`docs/future-plans.md`**](./docs/future-plans.md) | Built-in optional env flags (`BILLING_ENABLED`, `STRIPE_*`, `APPSIGNAL_*`, `MICROSOFT_CLIENT_*`) & product roadmap |

---

## Repository Structure

```text
reimbursex/
├── apps/
│   ├── web/              # Next.js 16 App Router, tRPC v11, Better Auth, /api/mcp, /api/attachments
│   └── api/              # Hono + PDFKit INR PDF export service (Railway)
├── packages/
│   ├── db/               # Prisma 7 schema & Neon PostgreSQL client
│   ├── email/            # Resend + React Email templates
│   ├── encryption/       # AES-256-GCM field encryption
│   ├── i18n/             # Pure English (en) message catalog with parity checks
│   ├── logger/           # Structured logging
│   └── ui/               # Shared Tailwind + Radix UI component library
├── docs/                 # Production documentation & Excalidraw-style SVG diagrams
└── scripts/              # Multi-club VVIET + Neon S3 seed script (seed-demo-user.mjs)
```

---

## Running Locally

```bash
# 1. Install dependencies
bun install

# 2. Push Prisma schema to PostgreSQL
bun --cwd packages/db run db:push

# 3. Seed VVIET clubs, students, admins, and S3 receipt proofs
bun scripts/seed-demo-user.mjs --reset

# 4. Start web (Next.js) and PDF API (Hono) in parallel
bun dev
```
