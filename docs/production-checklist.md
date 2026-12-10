# Production Cutover Checklist (Beta → Live)

Use this checklist when moving from the **50–60 user beta** (`sk_test_...` / `rzp_test_...`) to live paid production on `https://reimbursex.maheshs.tech/`.

---

## 1. Environment Variable Cutover (Vercel → Project Settings)

| Variable | Beta Value | Live Production Action |
| :--- | :--- | :--- |
| `STRIPE_SECRET_KEY` | `sk_test_...` | Replace with **Live** `sk_live_...` from Stripe Dashboard |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` (test) | Create live webhook pointing to `https://reimbursex.maheshs.tech/api/billing/webhook` and paste live `whsec_...` |
| `BILLING_ENABLED` | `true` | Keep `true` (ensure live Stripe prices carry `reimbursex_tier`, `reimbursex_seats`, `reimbursex_trial`) |
| `RAZORPAY_KEY_ID` | `rzp_test_...` | Replace with **Live** `rzp_live_...` |
| `RAZORPAY_KEY_SECRET` | Test secret | Replace with **Live** Razorpay Key Secret |
| `APPSIGNAL_*` | Live (`reimbursex-web`) | Already production-ready |
| `UPSTASH_REDIS_REST_*` | Live Upstash DB | Already production-ready |

---

## 2. Database & Storage Hygiene
- Create a **Neon Branch / Snapshot** before enabling live billing so beta data can be audited or archived cleanly.
- Verify `organization.billingEnforced = true` for new paid signups (while keeping any free showcase/demo orgs `billingEnforced = false`).

---

## 3. Pre-Launch Smoke Test
1. Visit `/welcome` and `/pricing` logged out — verify all 4 INR tiers and CTAs.
2. Sign up with a fresh email via Magic Link → create workspace → add `@domain` auto-join rule.
3. Submit an expense via Claude/Cursor MCP (`/api/mcp`) and verify it lands in Admin Reports with Cost Center budget bar + GSTIN/duplicate checks.
4. Approve, test UPI QR / UTR payout, and verify Slack/Discord webhook + AppSignal trace.
