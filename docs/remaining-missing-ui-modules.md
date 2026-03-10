# Remaining Missing UI Modules

> Generated 2026-03-08 — cross-referenced `docs/SYSTEM_ANALYSIS_EN.md` against the current codebase.
> All 24 modules from `docs/missing-ui-modules.md` have been implemented. The items below are additional features/pages described in the system analysis that do **not** yet exist in code.

---

## P1 — Customer-Facing Features

| # | Module | Route / Location | Description | System Analysis Reference |
|---|--------|-------------------|-------------|---------------------------|
| 1 | Social Login (Google/Facebook) | `/signin`, `/signup` | Add OAuth buttons and flow for Google and Facebook authentication. Backend already references social providers in the schema; frontend has no OAuth integration. | §3.1 Authentication — Social Login |
| 2 | Search Autocomplete / Suggestions | `<Header />` search input | Live dropdown with product suggestions, categories, and popular terms as the user types. Currently only a full results page exists (`/search`). | §3.3 Search — Autocomplete |
| 3 | Search History | `/search`, `<Header />` | Persist and display recent searches per user (local storage or API). Allow clearing history. | §3.3 Search — Search History |
| 4 | Product Comparison | `/compare`, product cards | Allow users to select 2–4 products and view a side-by-side comparison table of specs, price, and images. | §3.4 Products — Comparison |
| 5 | Report Inappropriate Reviews | `/product/:productId` reviews section | Add a "Report" button on each review that opens a reason modal and submits to the backend. | §3.6 Reviews — Report Inappropriate |
| 6 | Reorder from Previous Orders | `/account/orders`, `/account/orders/:orderId` | "Reorder" action button that adds all items from a past order back into the cart. | §3.7 Orders — Reorder |
| 7 | FAQ Page | `/about/faq` | Static or CMS-driven FAQ page with accordion sections. Should be added to the About sidebar layout. | §3.10 Information Pages — FAQ |
| 8 | Shopping Guide Page | `/about/shopping-guide` | Educational page explaining how to shop, payment options, shipping tiers, and return policy details. | §3.10 Information Pages — Shopping Guide |
| 9 | Blog / News Section | `/blog`, `/blog/:slug` | Listing page with article cards and individual article detail pages. Requires new components and potentially a CMS data source. | §3.11 Blog / News |

## P2 — Admin Features

| # | Module | Route / Location | Description | System Analysis Reference |
|---|--------|-------------------|-------------|---------------------------|
| 10 | Print Invoices / Delivery Slips / Shipping Labels | `/admin/orders/:orderId` | Generate and print PDF invoices, delivery slips, and shipping labels from the order detail view. | §4.4 Order Management — Print Documents |
| 11 | Report Export (Excel/PDF/CSV) | `/admin/reports` | Wire up the existing export button to actually generate and download files. Currently the button is present but has no logic. | §4.7 Reports — Export |
| 12 | Product Approval Workflow | `/admin/products` | Add an approval queue where staff-submitted products are reviewed and approved/rejected by admins before going live. | §4.3 Product Management — Approval Workflow |
| 13 | Customer Marketing Tools | `/admin/customers`, `/admin/marketing` (new) | Build campaign creation UI: select customer segments, compose email/push notification, schedule, and send. Segments are already displayed but no outreach features exist. | §4.6 Customer Management — Marketing Campaigns |
| 14 | Payment Gateway Configuration | `/admin/settings/payments` (new section) | Admin UI to configure payment providers (Stripe, PayPal, COD), toggle gateways, and set credentials. | §4.8 Settings — Payment Configuration |
| 15 | Shipping Configuration | `/admin/settings/shipping` (new section) | Admin UI to define shipping zones, carriers, rate tables, and free-shipping thresholds. | §4.8 Settings — Shipping Configuration |
| 16 | Email Template Management | `/admin/settings/email-templates` (new section) | WYSIWYG editor for transactional email templates (order confirmation, shipping notification, password reset, etc.). | §4.8 Settings — Email Templates |
| 17 | Audit / Activity Logs Viewer | `/admin/audit-logs` (new) | Searchable, filterable table of admin actions (who did what, when) for accountability and debugging. | §4.9 Audit Logs |

---

## Priority Recommendation

| Priority | Items | Rationale |
|----------|-------|-----------|
| **High** | 1 (Social Login), 2 (Autocomplete), 6 (Reorder), 10 (Print), 11 (Export) | Directly impact conversion, UX, and daily admin operations |
| **Medium** | 3 (Search History), 5 (Report Reviews), 12 (Approval), 14–15 (Payment/Shipping Config), 17 (Audit Logs) | Important for scale, compliance, and content moderation |
| **Low** | 4 (Compare), 7–9 (FAQ, Guide, Blog), 13 (Marketing), 16 (Email Templates) | Valuable but not blocking core workflows |
