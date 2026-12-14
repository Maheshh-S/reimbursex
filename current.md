# ReimburseX — Append-Only Engineering & Product Ledger (`current.md`)

> **STRICT RULE FOR ALL AGENTS & CONTRIBUTORS:**  
> This file is **APPEND-ONLY**. Never delete, rewrite, or reorder existing entries.  
> After **any** feature, bugfix, schema change, refactor, or deployment change, **append** a new dated entry at the bottom of this file documenting:  
> 1. **What** was implemented & **Why**  
> 2. **How** it was implemented (files created/edited, routes, DB models, tRPC/MCP tools, algorithms, specs, standards)  
> 3. **Decisions & Trade-offs**  
> 4. **Verification** (exact commands run and observed results)

---

## Entry 1 — Foundation: Performance Optimization, Auth Caching & Unpluggable `DEMO_MODE` (`5cfaf5b`)

- **Why**: Local dev startup (`bun run dev`) and route transitions were slow due to redundant UI build steps and uncached session/DB lookups; beta testers also needed a clean demo mode (`demo@maheshs.site`) that can be completely disabled in one env flip for production launch.
- **How Implemented**:
  - **UI Source Transpilation**: Updated `packages/ui/package.json` so `build` runs `echo 'ui transpiled from source'` (keeping `storybook:build` separate), letting Next.js `transpilePackages: ["@reimbursex/ui"]` compile directly without double-bundling.
  - **Next.js Package Optimization**: Enabled `experimental.optimizePackageImports` in `apps/web/next.config.js` for `lucide-react`, `@reimbursex/ui`, `date-fns`, and `recharts`.
  - **Auth Session Caching**: Enabled 5-minute `cookieCache` in `apps/web/src/server/better-auth/server.ts` to eliminate repeated Postgres session round-trips on every page navigation.
  - **Unpluggable `DEMO_MODE` Toggle**: Gated demo credentials, pitch modal (`floating-pitch-widget.tsx`), beta feedback (`beta-feedback-button.tsx`, `api/feedback/route.ts`), demo MCP bypass (`mcp/auth.ts`), and demo banners (`review-pay.tsx`, `marketing-landing.tsx`, `auth-form.tsx`) behind `DEMO_MODE`.
- **Tech / Standards**: Next.js 16 Turbopack, Better Auth `cookieCache`, Turborepo, Runtime Env injection (`PublicEnvScript`).
- **Decisions & Trade-offs**: Chose an explicit `DEMO_MODE` flag over maintaining a separate demo branch so 50–60 beta testers can test on `reimbursex.maheshs.tech` and production cutover is a single env toggle (`DEMO_MODE=false`).
- **Verification**: `bun run check`, `bun run typecheck`, `bunx turbo run build --filter=@reimbursex/web...`, and `bun run dev` (Ready in `412ms`) all passed.

---

## Entry 2 — Public SEO, AI-Agent Discovery, Policy Guardrails & Auditor MCP (`569a958`)

- **Why**: Unauthenticated visitors and search/AI crawlers previously hit auth redirects on `/` instead of an indexable product page; finance admins also needed duplicate detection, GSTIN validation, bulk transitions, and auditor MCP tools.
- **How Implemented**:
  - **Public SSR Landing & App Dashboard Split**: Moved authenticated dashboard to `apps/web/src/app/(app)/dashboard/page.tsx` and made `apps/web/src/app/page.tsx` render SSR `MarketingLanding` (HTTP 200) for guests/bots while redirecting signed-in users to `/dashboard`.
  - **Public Pages & Discovery Routes**: Added `/about`, `/contact`, `/docs`, `/llms.txt`, `/.well-known/mcp.json`, `robots.ts`, `sitemap.ts`, and `apps/web/src/proxy.ts` (`Accept: text/markdown` content negotiation + agent 404s via `apps/web/src/app/api/agent-md/route.ts`), plus `navigation-progress.tsx` for instant route-transition feedback.
  - **Finance Policy Guardrails**: Added `receiptRequiredAbove`, `enforceBudgetCap`, and `preventSelfApproval` to `packages/db/prisma/schema/settings.prisma` and enforced them in `apps/web/src/server/modules/report/report.service.ts`.
  - **Mod-36 GSTIN & Duplicate Detection**: Implemented `validateIndianGstin` (official Mod-36 weighted checksum), `extractGstinsFromTexts`, and `findPotentialDuplicateReports` in `apps/web/src/server/modules/report/report-guards.ts`.
  - **Bulk Admin Actions & CSV Export**: Added `bulkTransition` in `report.ts` + bulk selection UI in `admin-reports-grid.tsx`, and CSV export in `reporting-header.tsx`.
  - **Auditor MCP Tools**: Added `check_budget_status` and `audit_pending_claims` to `apps/web/src/server/mcp/server.ts`.
- **Decisions & Trade-offs**: Kept `Accept: text/markdown` negotiation in `proxy.ts` + `/api/agent-md` so AI agents get token-efficient Markdown while browsers receive full HTML.
- **Verification**: `bun run check`, `bun run typecheck`, `bun run test` (11/11 tasks), `bunx turbo run build --filter=@reimbursex/web...`, and live `curl` checks against `https://reimbursex.maheshs.tech` passed.

---

## Entry 3 — Global Multi-Currency FX Engine, 7-Language RTL i18n & Shareable Audit Links (`08b01ba`)

- **Why**: Expand ReimburseX from an India-only INR tool into a universal global SaaS for startups, companies, universities, nonprofits, and distributed teams worldwide.
- **How Implemented**:
  - **Universal Org Schema**: Added `OrgType` (`STARTUP`, `ENTERPRISE`, `COLLEGE_CLUB`, `SCHOOL`, `NGO`, `AGENCY`, `COMMUNITY`, `CUSTOM`), `baseCurrency`, `defaultLocale`, and `countryCode` to `organization.prisma`; added `preferredCurrency` to `settings.prisma`; added `originalAmount`, `originalCurrency`, `fxRate`, and `taxAmount` to `report.prisma` (and synced to Neon Postgres).
  - **Personalized Onboarding**: Created `org-presets.ts` and upgraded `onboarding-create-organization-form.tsx` to configure base currency, locale, and sample Cost Centers per organization type.
  - **Live FX Engine**: Built `fx.service.ts` + `fx.ts` tRPC router with Upstash Redis caching + Frankfurter (ECB) & Open ER API fallback + static fallback, plus `lib/currency.ts`, `currency-amount.tsx`, and multi-currency support in MCP `create_expense_report`.
  - **7-Language i18n + RTL**: Extended `packages/i18n` to 7 locales (`en`, `hi`, `de`, `es`, `fr`, `ja`, `ar` with `dir="rtl"` in `layout.tsx`), `locale-switcher.tsx`, and `/api/locale`.
  - **HMAC-Signed Shareable Audit Links (`/r/[token]`)**: Built `share-token.ts` (HMAC-SHA256 signed expiring tokens) and `apps/web/src/app/r/[token]/page.tsx` for read-only external auditor review, wired into `review-pay.tsx`.
- **Decisions & Trade-offs**: Locked FX conversion rate on the ledger at claim creation/submission time rather than recalculating dynamically at payout so historical financial audits remain immutable.
- **Verification**: `bun run check` (1,136 keys parity across 7 locales), `bun run typecheck`, `bun run test`, and `bunx turbo run build --filter=@reimbursex/web...` passed.

---

## Entry 4 — Interactive Spotlight Product Tour (`e5c9393`)

- **Why**: Give newly onboarded users a clear, non-intrusive, interactive walkthrough of ReimburseX's core surfaces with Next, Back, Skip, and replay capability.
- **How Implemented**:
  - Created `apps/web/src/components/product-tour.tsx` (`ProductTour` + `ProductTourTriggerButton`) using spotlight bounding-box highlighting on `data-tour` targets (`org-switcher`, `nav-mcp`, `nav-settings`, etc.), keyboard navigation (Arrow keys / Esc), and `localStorage` completion persistence.
  - Wired into `app-sidebar.tsx`, `app-navbar.tsx`, and `apps/web/src/app/(app)/layout.tsx`.
- **Decisions & Trade-offs**: Built a lightweight zero-dependency spotlight overlay instead of adding a heavy third-party tour library to keep client bundle size minimal.
- **Verification**: `bun run check`, `bun run typecheck`, and `bunx turbo run build --filter=@reimbursex/web...` passed.

---

## Entry 5 — Technical, GEO & Agentic SEO Hardening (`89eee10`)

- **Why**: Align ReimburseX with `ai-seo`, `seo-technical`, `seo-schema`, `seo-geo`, and `seo-agentic` guidelines so search engines and AI assistants (ChatGPT, Claude, Perplexity, Google AI Overviews) cite accurate pricing, currencies, languages, and MCP capabilities.
- **How Implemented**:
  - **Deliberate Crawler Groups**: Updated `apps/web/src/app/robots.ts` with explicit rules for `Googlebot`, `Bingbot`, `Applebot`, `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `GPTBot`, `ClaudeBot`, and `Google-Extended`, allowing `/.well-known/`.
  - **Fact Consistency & Discovery**: Synced `llms.txt/route.ts`, `api/agent-md/route.ts`, `.well-known/mcp.json/route.ts`, `layout.tsx`, and `page.tsx` to accurate global positioning and pricing (`₹0`, `₹999`, `₹2,499`, `₹6,999`).
  - **A2A Agent Card**: Added `apps/web/src/app/.well-known/agent-card.json/route.ts`.
  - **JSON-LD `@graph` & FAQ**: Added `WebSite`, `SoftwareApplication`, `Organization` (7 languages), and `FAQPage` JSON-LD + visible FAQ section in `apps/web/src/components/marketing-landing.tsx`.
  - **Security Headers**: Added `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, and `Permissions-Policy` in `apps/web/next.config.js`.
- **Verification**: `bun run check`, `bun run typecheck`, and `bunx turbo run build --filter=@reimbursex/web...` passed.

---

## Entry 6 — SaaS Master Roadmap Execution: Phases 2–6 (`bb40b70`)

- **Why**: Execute the full 6-phase SaaS product & engineering roadmap (`docs/saas-master-roadmap.md`) across Programmatic SEO, Policy Rules v2, Accounting Exports, Pre-Spend Approvals, and Developer API/Webhooks v2.
- **How Implemented**:
  - **Phase 2 (Programmatic SEO & Free Tools)**:
    - `apps/web/src/app/tools/gstin-validator/page.tsx` (15-char Mod-36 checksum, 37-state/UT decoder, PAN extractor, `WebApplication` JSON-LD).
    - `apps/web/src/app/tools/fx-expense-calculator/page.tsx` (multi-currency converter, `WebApplication` JSON-LD).
    - `apps/web/src/app/compare/[slug]/page.tsx` (`reimbursex-vs-expensify`, `reimbursex-vs-zoho-expense` with `FAQPage` JSON-LD).
    - `apps/web/src/app/solutions/[slug]/page.tsx` (`startups`, `universities`, `nonprofits`, `remote-teams`).
    - Updated `robots.ts`, `sitemap.ts`, `proxy.ts`, and added `apps/web/src/app/api/seo/indexnow/route.ts` (optional `INDEXNOW_KEY` ping).
  - **Phase 3 (Policy Rules Engine v2 & ChatOps)**:
    - Added `autoApproveBelow`, `multiLevelAbove`, and `categoryCaps` (`RECEIPT`/`TRAVEL`/`FOOD`) in `packages/db/prisma/schema/settings.prisma`, `apps/web/src/server/api/routers/settings.ts`, and `apps/web/src/server/modules/report/report.service.ts` (auto-approval below threshold, category cap checks on submit, Owner-only sign-off above `multiLevelAbove`).
    - Added HMAC-SHA256 verified ChatOps endpoint `apps/web/src/app/api/webhooks/slack-action/route.ts` (`x-reimbursex-signature` via `crypto.timingSafeEqual`).
  - **Phase 4 (Accounting Exports)**:
    - Created `apps/web/src/lib/accounting-export.ts` (`buildTallyPrimeXml` for Tally Prime Journal Vouchers and `buildAccountingJournalCsv` for Zoho Books / QuickBooks / Xero) and wired export buttons into `apps/web/src/modules/reporting/components/reporting-header.tsx`.
  - **Phase 5 (Pre-Spend Approvals & MCP Tools #12–13)**:
    - Added `PreSpendRequest` (`PreSpendStatus`) in `packages/db/prisma/schema/prespend.prisma`.
    - Built `apps/web/src/server/api/routers/pre-spend.ts` (`list`, `create`, `review`, `convertToReport` atomically incrementing `Organization.reportCounter`) and UI `apps/web/src/app/(app)/pre-spend/page.tsx` linked in `app-sidebar.tsx`.
    - Added `request_pre_spend` and `review_pre_spend` to `apps/web/src/server/mcp/server.ts` (13 tools total) and updated `.well-known/mcp.json` & `llms.txt`.
  - **Phase 6 (Public API v1 & Outbound Webhooks v2)**:
    - Added `OrgApiKey` and `OrgWebhookEndpoint` in `packages/db/prisma/schema/developer.prisma`.
    - Built `apps/web/src/server/modules/developer/webhook-dispatcher.ts` (`X-ReimburseX-Signature: sha256=...`) wired into `report.ts` and `pre-spend.ts`.
    - Built SHA-256 Bearer-authenticated REST endpoint `apps/web/src/app/api/v1/reports/route.ts`, `apps/web/src/server/api/routers/developer.ts`, and UI `apps/web/src/app/settings/org/developers/page.tsx` linked in `apps/web/src/modules/settings/lib/routes.ts`.
- **Decisions & Trade-offs**:
  - Kept Server Component comparison/solution pages free of client `buttonVariants()` calls (plain Tailwind utility classes) so Next.js 16 static prerendering succeeds cleanly.
  - Stored SHA-256 hashes of `rx_live_` API keys (`OrgApiKey.keyHash`) and displayed the raw secret once at creation.
- **Verification**:
  - `prisma db push` + `prisma generate`: Synced Neon Postgres (`neondb`) and generated Prisma Client `7.8.0`.
  - `bun run check`: 9/9 packages passed (1,136 i18n keys across 7 locales).
  - `bun run typecheck`: 15/15 tasks passed.
  - `bun run test`: Passed.
  - `bunx turbo run build --filter=@reimbursex/web...`: 7/7 tasks passed, 59/59 routes compiled.

---

## Entry 7 — 0-to-100 Security Audit, Client-Side CSP, API Hardening & MCP OAuth 2.1 (PKCE)

- **Why**: Close verified security/API gaps across webhooks, MCP signing, REST v1, and client-side CSP, and upgrade MCP onboarding so any AI agent (Claude, ChatGPT, Cursor) can authenticate via a browser OAuth 2.1 consent flow or 1-click deeplink/prompt.
- **How Implemented**:
  - **SSRF Protection (`apps/web/src/server/shared/url-safety.ts`)**: Created `isSafeExternalUrl()` requiring `https:` in production and blocking `localhost`, `.local`, `.internal`, loopback (`127.0.0.0/8`, `::1`), link-local (`169.254.0.0/16`), and private RFC1918 IPv4/IPv6 targets. Enforced at both write-time (`settings.ts`, `developer.ts`) and dispatch-time (`report-guards.ts`, `webhook-dispatcher.ts`).
  - **MCP Signing & Expiry (`apps/web/src/server/mcp/auth.ts`)**: Removed hardcoded dev fallback secret; enforced `BETTER_AUTH_SECRET` presence; added `iat`/`exp` (30-day default) to signed `rx_` tokens and added 5-minute HMAC-signed `rxcode_` OAuth authorization codes.
  - **MCP OAuth 2.1 + PKCE Browser Flow**:
    - `apps/web/src/app/.well-known/oauth-protected-resource/route.ts` (RFC 9728)
    - `apps/web/src/app/.well-known/oauth-authorization-server/route.ts` (RFC 8414)
    - `apps/web/src/app/api/mcp/oauth/register/route.ts` (RFC 7591 Dynamic Client Registration)
    - `apps/web/src/app/mcp/authorize/page.tsx` + `apps/web/src/app/api/mcp/oauth/authorize/route.ts` (Authenticated browser consent UI)
    - `apps/web/src/app/api/mcp/oauth/token/route.ts` (PKCE `S256` verification & Bearer token issuance)
    - Updated `apps/web/src/app/api/mcp/route.ts` to emit `WWW-Authenticate: Bearer resource_metadata=...` on `401` responses.
  - **1-Click `/mcp` Connect Hub (`apps/web/src/modules/mcp/components/mcp-connect-view.tsx`)**: Added **Add to Cursor (1-Click)** (`cursor://anysphere.cursor-deeplink/...`), **Copy 1-Click Agent Prompt**, OAuth 2.1 browser URL display, and all 13 MCP tools (`check_budget_status`, `audit_pending_claims`, `request_pre_spend`, `review_pre_spend`).
  - **ChatOps & REST v1 Hardening**:
    - `apps/web/src/app/api/webhooks/slack-action/route.ts`: Enforced 5-minute `x-reimbursex-timestamp` replay check, Zod payload validation, `owner`/`admin` membership check, `preventSelfApproval`, and `multiLevelAbove` checks.
    - `apps/web/src/app/api/v1/reports/route.ts`: Validated `status` against `z.nativeEnum(ReportStatus)`, added Upstash rate limiting (`checkMcpRateLimit`), and standardized JSON error responses.
  - **Client-Side Security (`apps/web/next.config.js`, `apps/web/src/app/api/attachments/[id]/route.ts`)**: Added `Content-Security-Policy-Report-Only` in `next.config.js` and `X-Content-Type-Options: nosniff` + `Content-Security-Policy: default-src 'none'; img-src 'self'; sandbox` on inline attachment previews.
- **Decisions & Trade-offs**:
  - Shipped `Content-Security-Policy-Report-Only` before enforcing `Content-Security-Policy` to prevent breaking third-party embeds (e.g., Google Drive pitch modal) while capturing violations.
  - Kept `?token=` compatibility alongside OAuth 2.1 Bearer tokens so existing Claude/Cursor configs continue working without disruption.
- **Verification**:
  - `bun run check`: 9/9 packages passed (1,136 i18n keys across 7 locales).
  - `bun run typecheck`: Passed.
  - `bun run test`: Passed.
  - `bunx turbo run build --filter=@reimbursex/web...`: Passed (all routes compiled cleanly).

---

## Entry 8 — Feature-by-Feature UI/UX, Internal Linking & Policy Controls Iteration

- **Why**: Iterate across every customer-facing and admin-facing feature to ensure complete UI parity, internal SEO linking, and smooth end-to-end workflows.
- **How Implemented**:
  - **Public Landing & Docs (`marketing-landing.tsx`, `apps/web/src/app/docs/page.tsx`)**: Added Docs & Free Tools links in `MarketingNavbar`, added footer internal links to `/tools/gstin-validator`, `/tools/fx-expense-calculator`, `/compare/reimbursex-vs-expensify`, and `/solutions/startups`, and updated `/docs` to document all 13 MCP tools, OAuth 2.1 browser authorization, and `GET /api/v1/reports`.
  - **Pre-Spend KPIs & Filtering (`apps/web/src/app/(app)/pre-spend/page.tsx`)**: Added summary KPI cards (`Pending Review`, `Approved & Ready`, `Converted to Claims`), status filter buttons (`ALL`, `PENDING`, `APPROVED`, `CONVERTED`, `REJECTED`), and a `View Report` link for converted requests.
  - **Policy Rules Engine v2 UI (`apps/web/src/modules/settings/components/org/policy-guardrails-card.tsx`)**: Added UI controls for `autoApproveBelow`, `multiLevelAbove` (Owner sign-off threshold), and per-category caps (`RECEIPT`, `TRAVEL`, `FOOD`) wired to `settings.updatePolicies`.
  - **Developer Settings UX (`apps/web/src/app/settings/org/developers/page.tsx`)**: Added Active/Paused status badge and live `Switch` toggle (`developer.toggleWebhook`) per webhook endpoint plus a 1-click Copy cURL quick-start block for `GET /api/v1/reports`.
- **Verification**:
  - `bun run check`: 9/9 packages passed (`1136 keys across 7 locales`).
  - `bun run typecheck`: Passed.
  - `bun run test`: Passed.
  - `bunx turbo run build --filter=@reimbursex/web...`: Passed cleanly.

---

## Entry 9 — User Language & Currency Settings, Member Removal & MCP Prompt Security Fix

- **Why**:
  1. Remove the Bearer token leak from the 1-click copyable MCP prompt and Cursor deeplink (`mcp-connect-view.tsx`).
  2. Give every user a clear UI in `/settings/user/general` (and mobile navbar) to change their **Platform Language** (7 languages incl. Arabic RTL) and **Preferred Currency** (`INR`, `USD`, `EUR`, `GBP`, `AED`, `SGD`, `JPY`, `AUD`, `CAD`).
  3. Enable organization admins/owners to **remove members** from an organization cleanly with audit logging.
- **How Implemented**:
  - **MCP OAuth-Only 1-Click Prompt & Cursor Deeplink (`apps/web/src/modules/mcp/components/mcp-connect-view.tsx`)**: Removed `bearerToken` from `universalSetupPrompt` and `cursorDeepLink`; both now point strictly to the OAuth 2.1 endpoint (`https://reimbursex.maheshs.tech/api/mcp`) so agents open the browser consent page (`/mcp/authorize`) instead of embedding secret tokens in chat prompts or deeplink URLs.
  - **User Language & Preferred Currency (`apps/web/src/lib/currency.ts`, `apps/web/src/server/api/routers/preferences.ts`, `apps/web/src/modules/settings/components/user/general-content.tsx`, `app-navbar.tsx`)**:
    - Exported `SUPPORTED_CURRENCIES` from `lib/currency.ts`.
    - Added `preferences.getDisplay` and `preferences.updateDisplay` in `preferences.ts`.
    - Added `LanguageAndCurrencySection` in `general-content.tsx` (syncs `/api/locale` cookie + DB `preferences.locale` + `preferences.preferredCurrency` + `router.refresh()`).
    - Made `LocaleSwitcher` visible on mobile as well in `app-navbar.tsx`.
  - **Remove Organization Member (`apps/web/src/server/api/routers/membership.ts`, `apps/web/src/modules/settings/components/org/update-member.tsx`)**:
    - Added `membership.remove` (`membershipProcedure`) blocking self-removal and owner removal, deleting the `Member` row and writing a `member.removed` `AuditEvent`.
    - Added 2-step **Remove Member → Confirm Remove** button inside `UpdateMemberSheet`.
- **Verification**:
  - `bun run check`: 9/9 packages passed (`1136 keys across 7 locales`).
  - `bun run typecheck`: Passed.
  - `bun run test`: Passed.
  - `bunx turbo run build --filter=@reimbursex/web...`: Passed cleanly.

---

## Entry 10 — Route-Aware End-to-End Interactive Product Guide (`ProductTour` v2)

- **Why**: Fix broken spotlight positioning, collapsed/hidden sidebar targets, mobile incompatibility, and passive-only steps, and make the guide automatically explain each new route a user visits across both `(app)` and `/settings/*`.
- **How Implemented**:
  - **Route-Aware Guide Engine (`apps/web/src/components/product-tour.tsx`)**:
    - Tracks visited routes in `localStorage` (`reimbursex_seen_routes_v2`) and supports global opt-out (`reimbursex_tour_muted_v2`) plus `?tour=1` and navbar `Tour` replay (`START_TOUR_EVENT`).
    - Automatically launches contextual guidance whenever a user visits a new route (`/dashboard`, `/reports`, `/pre-spend`, `/mcp`, `/admin/reports`, `/admin/reporting`, `/settings/user/general`, `/settings/org/members`, `/settings/org/allowances`, `/settings/org/cost-units`, `/settings/org/developers`).
    - Automatically expands the desktop sidebar via `[data-sidebar="trigger"]` if collapsed on a sidebar step, waits via `requestAnimationFrame` + `ResizeObserver` after `scrollIntoView` for pixel-accurate spotlight tracking, measures real popover dimensions (`cardRef`), docks to the **right** of left-sidebar items with directional carets (`◀` / `▲` / `▼`), and includes direct **"Open Feature →"** action buttons.
    - Made `ProductTourTriggerButton` visible on mobile (`inline-flex` with `hidden sm:inline` label).
  - **Sidebar & Settings Layout Wiring (`app-sidebar.tsx`, `apps/web/src/app/settings/layout.tsx`)**: Added `nav-reports` and `nav-prespend` `data-tour` anchors and mounted `<ProductTour />` in `/settings/layout.tsx`.
- **Verification**:
  - `bun run check`: 9/9 packages passed (`1136 keys across 7 locales`).
  - `bun run typecheck`: Passed.
  - `bun run test`: Passed.
  - `bunx turbo run build --filter=@reimbursex/web...`: Passed cleanly.

---

## Entry 11 — 4-Quadrant Spotlight Highlighting, Full 7-Language Translation & Live FX Currency Conversion

- **Why**:
  1. Fix missing target selectors and dim-overlay overlap in `ProductTour` so every route step visibly spotlights the exact element being explained.
  2. Replace English placeholder strings in `hi.json`, `de.json`, `es.json`, `fr.json`, `ja.json`, and `ar.json` so switching language translates every UI string cleanly.
  3. Convert every displayed monetary figure dynamically into the user's selected `preferredCurrency` using live ECB/FX rates.
- **How Implemented**:
  - **4-Quadrant Spotlight Cutout & Route Anchors (`apps/web/src/components/product-tour.tsx`, `pre-spend/page.tsx`, `mcp-connect-view.tsx`, `policy-guardrails-card.tsx`, `developers/page.tsx`)**: Added explicit `data-tour` / `data-slot` selectors for every route step (`/reports`, `/pre-spend`, `/mcp`, `/admin/reports`, `/admin/reporting`, `/settings/*`) and replaced the single `box-shadow` with 4 explicit backdrop scrim panels framing the highlighted target plus a pulsing primary ring.
  - **Complete 7-Language Translation (`packages/i18n/scripts/translate-locales.ts`, `packages/i18n/messages/*.json`)**: Added missing keys for `preSpend`, `connectAi`, and `productTour` in `en.json`, translated all 730 unique strings (1,144 keys) across `hi`, `de`, `es`, `fr`, `ja`, and `ar` while preserving `{icu}` placeholders, and wired `next-intl` translators into `app-sidebar.tsx` and `product-tour.tsx`.
  - **Live Global FX Conversion (`apps/web/src/server/api/routers/fx.ts`, `apps/web/src/components/currency-provider.tsx`, `apps/web/src/components/currency-amount.tsx`, `apps/web/src/app/layout.tsx`)**:
    - Added `fx.rates` (`publicProcedure`) backed by `getExchangeRate()` (Upstash Redis -> Frankfurter/ECB -> Open ER API).
    - Mounted `CurrencyProvider` (`useCurrency()`) in `layout.tsx` reading `preferences.getDisplay` and `fx.rates`.
    - Updated `CurrencyAmount`, `dashboard-report-list.tsx`, `dashboard-stats.tsx`, `report-expenses.tsx`, `review-details.tsx`, `review-expenses.tsx`, `review-insights.tsx`, and `pre-spend/page.tsx` to convert and format amounts live in the user's `preferredCurrency`.
- **Verification**:
  - `bun run check`: 9/9 packages passed (`1144 keys across 7 locales`).
  - `bun run typecheck`: 15/15 tasks passed.
  - `bun run test`: Passed.
  - `bunx turbo run build --filter=@reimbursex/web...`: Passed cleanly.
  - Committed locally (not pushed, per user instruction).

---

## Entry 12 — Universal Browser Device-Authorization MCP Flow & Demo Workspace Feature Seeding

- **Why**:
  1. Replace the Cursor-only `cursor://` deeplink on `/mcp` with an agent-agnostic **Universal Browser Device-Authorization** flow so any AI agent (Claude, Cursor, ChatGPT, Antigravity, or CLI) can initiate pairing, send the user to their browser to sign in and approve workspace access, and receive an encrypted one-time HMAC-SHA256 bearer token without exposing secrets in chat.
  2. Populate all 5 organizations owned by `demo@maheshs.site` with non-empty Pre-Spend requests, Policy Guardrails v2 settings, sample Developer API keys & webhooks, and a USD→INR foreign-currency expense.
- **How Implemented**:
  - **Prisma Pairing Model (`packages/db/prisma/schema/developer.prisma`)**: Added `McpConnectStatus` (`PENDING`, `AUTHORIZED`, `CONSUMED`) and `McpConnectSession` (`pairCode`, `pollTokenHash`, `userId`, `organizationId`, `encryptedToken`, `expiresAt`). Pushed schema to Neon and regenerated Prisma Client 7.8.0.
  - **Device-Auth API & Browser Consent (`apps/web/src/app/api/mcp/connect/start/route.ts`, `approve/route.ts`, `poll/route.ts`, `apps/web/src/app/mcp/connect/page.tsx`, `consent-client.tsx`)**:
    - `POST /api/mcp/connect/start`: Rate-limited via Upstash Redis (`checkMcpRateLimit`), cleans expired sessions, issues `RX-XXXX-XXXX` `pairCode` + SHA-256-hashed `pollToken` (5-min TTL) and returns `connectUrl` and `pollUrl`.
    - `/mcp/connect`: Server-rendered consent page with session check, workspace selector, and `McpConnectConsentClient` approval action.
    - `POST /api/mcp/connect/approve`: Verifies Better Auth session and org membership, mints `createMcpToken()`, encrypts it with AES-256-GCM (`@/lib/banking/cryptic`), and marks the session `AUTHORIZED`.
    - `GET /api/mcp/connect/poll`: Atomically claims `AUTHORIZED -> CONSUMED` via `updateMany`, decrypts the token once, and returns `{ status: "authorized", endpoint, accessToken, organizationName }`.
  - **MCP UI & Docs (`apps/web/src/modules/mcp/components/mcp-connect-view.tsx`, `apps/web/src/app/docs/page.tsx`, `apps/web/src/app/llms.txt/route.ts`)**: Removed `cursorDeepLink`, updated the 1-click prompt to use `/api/mcp/connect/start` → `/mcp/connect` → `/api/mcp/connect/poll`, and documented the flow in `/docs` and `/llms.txt`.
  - **Demo Feature Seeding (`packages/db/prisma/seed-demo-features.ts`)**: Idempotently seeded all 5 `demo@maheshs.site` organizations (`vistara-club`, `reimbursex-india`, `vistara-vviet`, `gravviety-vviet`, `gdgoc-vviet`) with Policy Guardrails v2 (`Settings`), 3 `PreSpendRequest` rows (`PENDING`, `APPROVED`, `CONVERTED`), sample `OrgApiKey` + `OrgWebhookEndpoint`, and a `$49.00 USD` (`₹4,140.50` @ `84.50`) expense.
- **Verification**:
  - `bun run check`: 9/9 tasks passed (Biome + i18n parity 1144 keys across 7 locales).
  - `bun run typecheck`: 15/15 tasks passed.
  - `bun run test`: Passed.
  - `bunx turbo run build --filter=@reimbursex/web...`: 7/7 tasks passed cleanly.
  - Committed locally (not pushed, per user instruction).
