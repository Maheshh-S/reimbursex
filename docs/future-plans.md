# Future Plans & Built-In Optional Capabilities

ReimburseX is architected for production scale. Several enterprise capabilities are **already implemented in the codebase behind optional environment flags** (currently turned off for the zero-cost demo deployment) and can be enabled instantly without code changes, alongside our next-phase product roadmap.

---

## 1. Built-In Features Ready to Enable (Optional Env Vars)

All variables below are validated in [`apps/web/src/env.js`](../apps/web/src/env.js) and documented for one-click activation:

### A. Stripe Seat-Based SaaS Billing & Trials
- **Current State:** Disabled (`BILLING_ENABLED` unset) so all organizations run free with unlimited seats.
- **Built-In Code:** Full Stripe checkout, webhook handler, seat counting, `TrialSidebarNotice`, and `BillingBanner` already exist in `apps/web/src/server/modules/billing/`.
- **Enable With:**
  ```env
  BILLING_ENABLED=true
  STRIPE_SECRET_KEY=sk_live_...
  STRIPE_WEBHOOK_SECRET=whsec_...
  ```

### B. Microsoft Entra ID (Azure AD) Enterprise SSO
- **Current State:** Optional (`MICROSOFT_CLIENT_ID` / `MICROSOFT_CLIENT_SECRET` unset); users sign in via Email/Password or Magic Link.
- **Built-In Code:** Better Auth Microsoft OAuth provider is wired and activates automatically when credentials are provided—ideal for universities or enterprises using `@organization.edu` / Microsoft 365 accounts.
- **Enable With:**
  ```env
  MICROSOFT_CLIENT_ID=...
  MICROSOFT_CLIENT_SECRET=...
  ```

### C. AppSignal Full-Stack APM, Tracing & Error Monitoring
- **Current State:** Disabled (`APPSIGNAL_PUSH_API_KEY` unset).
- **Built-In Code:** Server instrumentation (`appsignal.cjs`), browser error tracking, and CI release markers are already integrated.
- **Enable With:**
  ```env
  APPSIGNAL_PUSH_API_KEY=...
  APPSIGNAL_APP_NAME=reimbursex-web
  APPSIGNAL_APP_ENV=production
  APPSIGNAL_FRONTEND_KEY=...
  APP_REVISION=<git-sha>
  ```

### D. Automated Domain Joining Rules (`JoiningRule`)
- **Current State:** Schema & service implemented (`packages/db/prisma/schema/joining.prisma` and `apps/web/src/server/modules/joining/`).
- **Capability:** Automatically enrolls new users whose verified email domain matches (e.g., `*@vviet.edu.in`) into their respective club/organization on first sign-in without manual invites.

### E. Multi-Language Localization (`@reimbursex/i18n`)
- **Current State:** Locked to pure English (`en`) for clarity.
- **Capability:** Message-parity-checked i18n pipeline (`bun run check` verifies 1,133 keys) ready to add regional Indian languages (Kannada, Hindi, Tamil) or international locales.

### F. Low-Memory VPS / Container Build Tuning
- **Variable:** `TURBOPACK_MEMORY_LIMIT_MB` (optional integer, e.g. `1024`)
- **Purpose:** Caps Next.js Turbopack RSS memory when self-hosting on small VPS instances or constrained CI runners.

---

## 2. Next-Phase Product Roadmap

| Priority | Feature | Impact |
| :--- | :--- | :--- |
| **P0** | **Automated UPI / IMPS Payouts (RazorpayX / Cashfree)** | Trigger real-time bank/UPI disbursements directly when the Treasurer marks a report `PAID`, with UTR reference logging. |
| **P1** | **WhatsApp & Slack Approval Notifications** | Let Chairmen and Treasurers approve or request revisions on pending claims with one tap from WhatsApp or Slack. |
| **P1** | **Cost Center Budget Caps & Alerts** | Set per-event budgets (e.g., ₹50,000 for `VST-STG`) and warn reviewers when a club approaches 80% / 100% utilization. |
| **P2** | **Automated GSTIN & Duplicate Bill Detection** | Validate vendor GSTIN format/checksum and flag duplicate invoice numbers or timestamps across reports. |
| **P2** | **MCP Attachment Upload Support** | Allow AI clients to pass base64 receipt images directly through `add_expense_to_report` into Neon S3. |
