# ReimburseX

**ReimburseX** is a modern expense & reimbursement management platform built for Indian teams and organizations. It handles the full lifecycle of an expense report — from itemized receipt, travel, and meal allowance submission through review, approval, and INR (`₹`) payout via Indian Bank Transfer (IFSC) or UPI QR.

## Key Features

- **Expense Reports (INR ₹)** — submit reports with itemized expenses, receipts, travel mileage, and daily meal allowances in Indian Rupees (`₹`).
- **Receipt Attachments** — upload supporting documents per expense (S3-compatible object storage).
- **Review & Approval Workflow** — reports move through `Draft → Pending Approval → Needs Revision / Accepted / Rejected → Paid` with full audit history.
- **Multi-Tenant Organizations** — each organization manages its own members, roles, cost centers, and allowance rates.
- **Passwordless & Demo Auth** — sign in via Magic Link email (Resend) or Email & Password.
- **Encrypted Indian Banking & UPI Payouts** — account numbers, IFSC codes, and UPI IDs are encrypted field-by-field and snapshotted at submission time, with instant UPI QR code generation for payouts.
- **PDF & CSV Export** — generate summary PDFs and CSV exports for reports and analytics.

## Tech Stack

- **Web**: Next.js (App Router), React, TypeScript, Tailwind CSS, tRPC, TanStack Query/Table/Form
- **API**: Hono, PDFKit
- **Database**: PostgreSQL (Neon) with Prisma ORM
- **Auth**: Better Auth
- **Email**: Resend + React Email
- **Storage**: Neon S3-compatible Object Storage

## Running Locally

```bash
bun install
bun --cwd packages/db run db:push
bun scripts/seed-demo-user.mjs
bun dev
```
