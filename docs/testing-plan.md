# Linea Jewelry — MCP Playwright Testing Plan

## What is This Document?

This is a step-by-step guide for testing every major feature of the Linea Jewelry e-commerce site using **MCP Playwright** — browser automation tools available inside Claude Code. You do **not** need to install anything or write test files. You simply ask Claude Code to run each test, and it will drive a real browser on your behalf.

### How MCP Playwright Works

Each tool call controls a real browser. The key tools:

| Tool | What it does |
|---|---|
| `browser_navigate` | Go to a URL |
| `browser_snapshot` | Take an accessibility snapshot of the page (reads the DOM) |
| `browser_click` | Click an element by its accessible name/role |
| `browser_fill_form` | Type text into an input field |
| `browser_take_screenshot` | Save a visual screenshot |
| `browser_evaluate` | Run JavaScript on the page (check localStorage, etc.) |
| `browser_press_key` | Press a keyboard key (Enter, Escape, Tab) |
| `browser_select_option` | Choose from a dropdown |
| `browser_wait_for` | Wait for an element or network idle |

### How to Run a Test

Copy the test ID and name, then paste it to Claude Code. For example:

> "Run test P0-03: Admin Login (Happy Path) using MCP Playwright."

Claude will translate the steps into browser tool calls automatically. You just watch and review the results.

---

## Pre-Flight Checklist

Run these **before ANY testing session**. All must pass.

| # | Check | How to Verify | Pass? |
|---|---|---|---|
| PF-01 | Backend server running | `browser_navigate` to `http://localhost:3001/api/health` — should return JSON with `"status":"ok"` | [ ] |
| PF-02 | Frontend dev server running | `browser_navigate` to `http://localhost:8080` — should show the Linea homepage | [ ] |
| PF-03 | Database seeded | Navigate to `http://localhost:8080/signin`, sign in with `admin` / `admin123` — should succeed | [ ] |
| PF-04 | All 3 test accounts work | `admin`/`admin123`, `staff`/`staff123`, `customer1`/`customer123` | [ ] |

**If PF-01 fails**: Run `cd backend && npm run dev` in a terminal.
**If PF-02 fails**: Run `npm run dev` in the project root.
**If PF-03 fails**: Run `cd backend && npm run prisma:seed` to populate the database.

---

## Test Priority Levels

- **P0 — Show-Stopper**: If this breaks during the demo, the entire app looks non-functional. Test these first.
- **P1 — High Impact**: Core user journeys. Breakage is obvious and embarrassing.
- **P2 — Medium Impact**: Important features but less likely to be demoed live.
- **P3 — Low Impact**: Nice to verify, but failure is tolerable for a demo.

---

## Recommended Execution Order

Run tests sequentially in this order. Each phase builds on the previous one.

| Order | Test IDs | Phase | Est. Time |
|---|---|---|---|
| 1 | PF-01 to PF-04 | Pre-flight checklist | 2 min |
| 2 | P0-01 to P0-10 | Foundation + Shopping | 15 min |
| 3 | P1-01 to P1-10 | Core Journeys | 15 min |
| 4 | P2-01 to P2-16 | Secondary Features | 15 min |
| 5 | P3-01 to P3-04 | Polish | 5 min |

**Minimum for demo confidence**: Pre-flight + P0 only (~17 min).
**Full coverage**: All phases (~52 min).

---

## Phase 1: Foundation (P0)

These tests verify the infrastructure is working. Every other test depends on these.

---

### TEST P0-01: Backend Health Check

**Goal**: Confirm the API is reachable.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:3001/api/health` | Page loads |
| 2 | `browser_snapshot` | Read page content | Contains `"status":"ok"` and a `timestamp` field |

**Pass**: JSON response includes a success/ok status.
**Fail**: Page does not load, or returns an error.

---

### TEST P0-02: Homepage Loads

**Goal**: Confirm the frontend renders correctly.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080` | Page loads |
| 2 | `browser_snapshot` | Read the page | Should contain navigation bar with "Linea" logo, hero section, featured products |
| 3 | `browser_take_screenshot` | Capture the homepage | Visual confirmation of layout |

**Pass**: Homepage renders with header, hero, featured products section, and footer.
**Fail**: Blank page, error screen, or React crash.

---

### TEST P0-03: Admin Login (Happy Path)

**Goal**: Verify admin login works. This unlocks the entire dashboard.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/signin` | Sign-in form visible |
| 2 | `browser_snapshot` | Read the form | Should see inputs with `id="username"` and `id="password"` |
| 3 | `browser_fill_form` | Fill `#username` with `admin` | Field populated |
| 4 | `browser_fill_form` | Fill `#password` with `admin123` | Field populated |
| 5 | `browser_click` | Click the submit / "Dang nhap" button | Form submits |
| 6 | `browser_wait_for` | Wait for navigation away from `/signin` | Redirected to homepage |
| 7 | `browser_snapshot` | Read the page | Navigation should show user avatar/menu instead of "Dang nhap" link |
| 8 | `browser_evaluate` | Run `localStorage.getItem('accessToken')` | Returns a non-null JWT string |

**Pass**: Redirected to homepage, access token stored, user menu visible.
**Fail**: Error message appears, stays on sign-in page, or no token in localStorage.

---

### TEST P0-04: Login — Wrong Credentials (Error Path)

**Goal**: Verify login rejects bad credentials gracefully.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/signin` | Sign-in form visible |
| 2 | `browser_fill_form` | Fill `#username` with `admin` | Field populated |
| 3 | `browser_fill_form` | Fill `#password` with `wrongpassword` | Field populated |
| 4 | `browser_click` | Click "Dang nhap" button | Form submits |
| 5 | `browser_snapshot` | Read the page | Error message should appear (e.g., toast or inline error) |

**Pass**: Error message displayed, user stays on sign-in page.
**Fail**: App crashes, no error shown, or user gets logged in.

---

### TEST P0-05: Customer Login

**Goal**: Verify customer login works (needed for shopping flow tests later).

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/signin` | Sign-in form |
| 2 | `browser_fill_form` | Fill `#username` with `customer1` | Field populated |
| 3 | `browser_fill_form` | Fill `#password` with `customer123` | Field populated |
| 4 | `browser_click` | Click "Dang nhap" | Submits |
| 5 | `browser_wait_for` | Wait for navigation to `/` | Redirected |
| 6 | `browser_evaluate` | Run `localStorage.getItem('accessToken')` | Non-null token |

**Pass**: Customer logged in, redirected to homepage.
**Fail**: Login rejected or error.

---

### TEST P0-06: Staff Login

**Goal**: Verify staff login works (needed for staff-scoped admin tests later).

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/signin` | Sign-in form |
| 2 | `browser_fill_form` | Fill `#username` with `staff` | Field populated |
| 3 | `browser_fill_form` | Fill `#password` with `staff123` | Field populated |
| 4 | `browser_click` | Click "Dang nhap" | Submits |
| 5 | `browser_wait_for` | Wait for navigation to `/` | Redirected |

**Pass**: Staff logged in successfully.
**Fail**: Login rejected.

---

### TEST P0-07: Browse Product Catalog

**Goal**: Verify products load from the database and display on category pages.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/category/earrings` | Category page loads |
| 2 | `browser_snapshot` | Read page content | Should show product cards with names, prices, and images |
| 3 | `browser_take_screenshot` | Capture the page | Visual grid of product cards |

**Pass**: Product cards visible with names, prices, and images.
**Fail**: Empty page, loading spinner that never resolves, or error.

---

### TEST P0-08: Product Detail Page

**Goal**: Verify a single product page renders with all info.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/product/pantheon` | Product page loads |
| 2 | `browser_snapshot` | Read the page | Should show: product name "Pantheon", price, description, "Add to cart" button, image area |
| 3 | `browser_take_screenshot` | Capture | Visual confirmation of product layout |

**Pass**: Product name, price, image area, and add-to-cart button visible.
**Fail**: Error page, or missing key elements.

---

### TEST P0-09: Add to Cart

**Goal**: Verify the complete add-to-cart flow.

**Precondition**: Must be logged in as customer (run P0-05 first, or include login steps).

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | — | Login as customer (P0-05 steps) | Logged in |
| 2 | `browser_navigate` | Go to `http://localhost:8080/product/pantheon` | Product page |
| 3 | `browser_snapshot` | Read the page | See variant selectors (size/material) if product has variants, or just the add-to-cart button |
| 4 | `browser_click` | Click a size option if available (first available size button) | Size selected (button highlighted) |
| 5 | `browser_click` | Click a material option if available | Material selected |
| 6 | `browser_click` | Click "Them vao gio hang" (Add to cart) button | Item added |
| 7 | `browser_snapshot` | Read the page | Toast notification should appear, or cart icon badge shows "1" |
| 8 | `browser_navigate` | Go to `http://localhost:8080/cart` | Cart page loads |
| 9 | `browser_snapshot` | Read the page | Cart should contain "Pantheon" with quantity 1 |

**Pass**: Product appears in cart with correct name and quantity.
**Fail**: Toast error, cart empty, or item details wrong.

---

### TEST P0-10: Cart Operations (Update Quantity)

**Goal**: Verify cart manipulation works.

**Precondition**: Cart has at least one item (run P0-09 first).

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/cart` | Cart page with items |
| 2 | `browser_snapshot` | Read the page | See item(s) with quantity controls and subtotal |
| 3 | `browser_click` | Click the "+" (increase) button next to the item | Quantity increases to 2 |
| 4 | `browser_snapshot` | Read the page | Quantity shows 2, subtotal updated |
| 5 | `browser_click` | Click the "-" (decrease) button | Quantity decreases to 1 |
| 6 | `browser_snapshot` | Verify quantity is 1 | Correct |

**Pass**: Quantity updates and subtotal recalculates correctly.
**Fail**: Quantity does not change, or price does not update.

---

## Phase 2: Core Customer Journeys (P1)

---

### TEST P1-01: Complete Checkout (COD Payment)

**Goal**: The most critical customer journey — placing an order.

**Precondition**: Logged in as customer with items in cart (from P0-09/P0-10).

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/cart` | Cart page with items |
| 2 | `browser_click` | Click the checkout / "Thanh toan" button | Navigate to checkout page |
| 3 | `browser_snapshot` | Read checkout page | Should show: shipping details form, order summary, payment method options |
| 4 | — | Verify pre-fill | Check that email, name, phone fields are auto-populated from account |
| 5 | `browser_fill_form` | Fill shipping address fields if not pre-filled (recipientName, phone, province, district, ward, address detail) | Fields filled |
| 6 | `browser_click` | Select payment method "COD" (Cash on Delivery) if not already selected | COD selected |
| 7 | `browser_click` | Click the place order / submit button | Order processing |
| 8 | `browser_wait_for` | Wait for navigation to order confirmation page `/order-confirmation/*` | Redirected |
| 9 | `browser_snapshot` | Read confirmation page | Should show order code (e.g., "ORD-..."), order summary, total amount |
| 10 | `browser_take_screenshot` | Capture confirmation | Visual proof of successful order |

**Pass**: Order placed, confirmation page shows order code and summary.
**Fail**: Error during submission, stuck on checkout, or no confirmation.

---

### TEST P1-02: Voucher Application During Checkout

**Goal**: Verify the WELCOME10 voucher code works.

**Precondition**: Logged in as customer with items in cart totaling above 1000 (the voucher minimum).

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | — | Ensure cart has items totaling > 1000 | Cart ready |
| 2 | `browser_navigate` | Go to checkout page (via cart or directly) | Checkout page |
| 3 | `browser_snapshot` | Read the page | Find voucher/discount code input field |
| 4 | `browser_fill_form` | Type `WELCOME10` into the voucher input | Code entered |
| 5 | `browser_click` | Click "Apply" / "Ap dung" button | Voucher applied |
| 6 | `browser_snapshot` | Read the page | Should show discount amount (10% off, capped at 500), updated total |

**Pass**: Discount applied, total reduced correctly.
**Fail**: Error message, or total unchanged.

---

### TEST P1-03: Product Search

**Goal**: Verify search functionality.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080` | Homepage |
| 2 | `browser_click` | Click the search icon in the navigation header | Search input appears |
| 3 | `browser_fill_form` | Type `Pantheon` into the search input | Text entered |
| 4 | `browser_press_key` | Press `Enter` | Navigate to search results |
| 5 | `browser_snapshot` | Read results page | Should show "Pantheon" product in results |

**Pass**: Search returns relevant products.
**Fail**: Empty results, search doesn't trigger, or error.

---

### TEST P1-04: Sign Up (New Account Registration)

**Goal**: Verify new user registration works.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/signup` | Sign-up form |
| 2 | `browser_snapshot` | Read the form | Fields visible: firstname, lastname, username, email, password |
| 3 | `browser_fill_form` | Fill firstname: `Test` | Filled |
| 4 | `browser_fill_form` | Fill lastname: `User` | Filled |
| 5 | `browser_fill_form` | Fill username: `testuser_demo` | Filled |
| 6 | `browser_fill_form` | Fill email: `testuser@demo.com` | Filled |
| 7 | `browser_fill_form` | Fill password: `Demo123456` | Filled |
| 8 | `browser_click` | Click "Dang ky" (Sign up) button | Form submits |
| 9 | `browser_wait_for` | Wait for navigation | Redirected to sign-in page |
| 10 | `browser_snapshot` | Read the page | Should be on `/signin` page with success message |

**Pass**: Redirected to sign-in page after successful registration.
**Fail**: Validation errors, server error, or stays on signup page.

> **Note**: This creates a real user in the database. Only run once per test session unless you reset the DB.

---

### HELPER: Admin Login Sequence

Use this before every admin test (or run it once and keep the session):

1. `browser_navigate` to `http://localhost:8080/signin`
2. `browser_fill_form` username: `admin`, password: `admin123`
3. `browser_click` "Dang nhap"
4. `browser_wait_for` navigation to `/`
5. `browser_navigate` to `http://localhost:8080/dashboard`

---

### TEST P1-05: Admin Dashboard Loads

**Goal**: Verify dashboard renders with KPI cards and charts.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | — | Admin login (helper above) | Logged in as admin |
| 2 | `browser_navigate` | Go to `http://localhost:8080/dashboard` | Dashboard page |
| 3 | `browser_snapshot` | Read the page | Should show: KPI cards (revenue, orders, customers, products), chart area, recent orders section |
| 4 | `browser_take_screenshot` | Capture dashboard | Visual proof of data rendering |

**Pass**: Dashboard renders with data cards, chart, and tables.
**Fail**: Blank page, access denied, or loading spinners that never resolve.

---

### TEST P1-06: Admin — Product List

**Goal**: Verify product management page loads with seeded products.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/dashboard/products` | Products page |
| 2 | `browser_snapshot` | Read the page | Should show table/list with products: Pantheon, Eclipse, Halo, Oblique, Lintel, Shadowline. Status badges (ACTIVE), prices, search bar, "Add Product" button |
| 3 | `browser_take_screenshot` | Capture | Visual proof |

**Pass**: 6 seeded products listed with names, prices, statuses.
**Fail**: Empty list or error.

---

### TEST P1-07: Admin — Create Product

**Goal**: Verify product creation flow.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/dashboard/products` | Products page |
| 2 | `browser_click` | Click "Add Product" / "Them san pham" / "+" button | Create product dialog/form opens |
| 3 | `browser_snapshot` | Read the form | Should show fields: name, price, description, category dropdown, SKU, etc. |
| 4 | `browser_fill_form` | Fill product name: `Demo Ring` | Filled |
| 5 | `browser_fill_form` | Fill price: `1500` | Filled |
| 6 | `browser_fill_form` | Fill description: `A beautiful demo ring for testing` | Filled |
| 7 | `browser_select_option` or `browser_click` | Choose "Nhan" (Rings) from category dropdown | Selected |
| 8 | `browser_click` | Click Save / Create button | Submits |
| 9 | `browser_snapshot` | Read the page | New product "Demo Ring" should appear in the list with status DRAFT |

**Pass**: Product created and visible in list with DRAFT status.
**Fail**: Validation error, server error, or product not appearing.

---

### TEST P1-08: Admin — Product Status Workflow

**Goal**: Verify the approval workflow DRAFT -> PENDING_APPROVAL -> ACTIVE.

**Precondition**: "Demo Ring" product created in P1-07.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | — | Find "Demo Ring" in the products list | Product visible with DRAFT status |
| 2 | `browser_click` | Click on "Demo Ring" row or its edit button | Product detail/edit panel opens |
| 3 | `browser_snapshot` | Read the form/panel | Should show current status DRAFT and workflow action buttons |
| 4 | `browser_click` | Click "Submit for Approval" / "Gui duyet" or equivalent status change button | Status changes to PENDING_APPROVAL |
| 5 | `browser_snapshot` | Verify status | Shows PENDING_APPROVAL |
| 6 | `browser_click` | Click "Approve" / "Duyet" / "Activate" button | Status changes to ACTIVE |
| 7 | `browser_snapshot` | Verify status badge shows ACTIVE | Confirmed |

**Pass**: Product progresses through DRAFT -> PENDING_APPROVAL -> ACTIVE.
**Fail**: Status buttons missing, transition fails, or wrong status shown.

---

### TEST P1-09: Admin — Order Management

**Goal**: Verify order list loads and status can be updated.

**Precondition**: At least one order exists (from P1-01).

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/dashboard/orders` | Orders page |
| 2 | `browser_snapshot` | Read the page | Should show order list with order codes, customer names, statuses, and amounts |
| 3 | `browser_click` | Click on the first/most recent order row | Order detail panel/sheet opens |
| 4 | `browser_snapshot` | Read order detail | Should show: order code, items, amounts, customer info, current status, status change controls |
| 5 | `browser_click` | Change status from PENDING to CONFIRMED (click the appropriate button/dropdown) | Status updates |
| 6 | `browser_snapshot` | Verify new status | Shows CONFIRMED |
| 7 | `browser_take_screenshot` | Capture the updated order | Visual proof |

**Pass**: Order detail loads, status update succeeds with visual confirmation.
**Fail**: Empty order list, order detail doesn't open, or status update fails.

---

### TEST P1-10: Admin — Category Management

**Goal**: Verify category page loads with seeded data.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/dashboard/categories` | Categories page |
| 2 | `browser_snapshot` | Read the page | Should show seeded categories: Bong Tai (Earrings), Vong Tay (Bracelets), Day Chuyen (Necklaces), Nhan (Rings) |
| 3 | `browser_take_screenshot` | Capture | Visual proof |

**Pass**: 4 categories displayed with names.
**Fail**: Empty list or error.

---

## Phase 3: Admin Secondary Features (P2)

All tests in this phase require admin login.

---

### TEST P2-01: Admin — Customer Management

**Goal**: Verify customer list loads.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/dashboard/customers` | Customers page |
| 2 | `browser_snapshot` | Read the page | Should show user list including customer@gmail.com |
| 3 | `browser_take_screenshot` | Capture | Visual proof |

**Pass**: Customer records visible with names and emails.
**Fail**: Empty list or access denied.

---

### TEST P2-02: Admin — Inventory Management

**Goal**: Verify inventory page and stock levels.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/dashboard/inventory` | Inventory page |
| 2 | `browser_snapshot` | Read the page | Should show product stock levels, possibly low stock alerts |
| 3 | `browser_take_screenshot` | Capture | Visual proof |

**Pass**: Inventory data displayed with stock quantities.
**Fail**: Empty page or error.

---

### TEST P2-03: Admin — Voucher Management

**Goal**: Verify voucher list and the seeded WELCOME10 voucher.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/dashboard/vouchers` | Vouchers page |
| 2 | `browser_snapshot` | Read the page | Should show WELCOME10 voucher with type PERCENTAGE, value 10%, min order 1000 |
| 3 | `browser_take_screenshot` | Capture | Visual proof |

**Pass**: WELCOME10 voucher visible with correct details.
**Fail**: Empty list or wrong data.

---

### TEST P2-04: Admin — Supplier Management

**Goal**: Verify supplier page loads.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/dashboard/suppliers` | Suppliers page |
| 2 | `browser_snapshot` | Read the page | Should show "VN Jewelry Supply Co." with contact info |
| 3 | `browser_take_screenshot` | Capture | Visual proof |

**Pass**: Supplier record visible.
**Fail**: Empty list or error.

---

### TEST P2-05: Admin — Reports

**Goal**: Verify reports page renders charts and data.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/dashboard/reports` | Reports page |
| 2 | `browser_snapshot` | Read the page | Should show analytics sections: revenue, orders by status, products by category, top selling |
| 3 | `browser_take_screenshot` | Capture | Visual proof of charts |

**Pass**: Report sections and charts render.
**Fail**: Blank page or error.

---

### TEST P2-06: Admin — System Settings

**Goal**: Verify settings page loads.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/dashboard/settings` | Settings page |
| 2 | `browser_snapshot` | Read the page | Should show key-value settings interface |

**Pass**: Settings page renders with form/table.
**Fail**: Error or access denied.

---

### TEST P2-07: Admin — Audit Logs

**Goal**: Verify audit log page loads.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/dashboard/audit-logs` | Audit logs page |
| 2 | `browser_snapshot` | Read the page | Should show log entries (more entries if tests were run earlier in the session) |

**Pass**: Page renders with log table/list.
**Fail**: Error or access denied.

---

## Phase 3b: Customer Account Features (P2)

All tests require customer login (`customer1` / `customer123`).

---

### TEST P2-08: Account Dashboard

**Goal**: Verify customer account pages load.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | — | Login as customer (P0-05 steps) | Logged in |
| 2 | `browser_navigate` | Go to `http://localhost:8080/account` | Account dashboard |
| 3 | `browser_snapshot` | Read the page | Should show account sidebar with links: Dashboard, Profile, Addresses, Change Password, Orders |
| 4 | `browser_take_screenshot` | Capture | Visual proof |

**Pass**: Account layout with sidebar navigation and user info.
**Fail**: Redirected to login, or blank page.

---

### TEST P2-09: Edit Profile

**Goal**: Verify profile editing works.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/account/profile` | Edit profile page |
| 2 | `browser_snapshot` | Read the form | Should show pre-filled fields: first name, last name, email (read-only), phone |
| 3 | `browser_fill_form` | Clear and type new phone number: `0909999999` | Field updated |
| 4 | `browser_click` | Click save/update button | Submits |
| 5 | `browser_snapshot` | Read the page | Success toast or updated data shown |

**Pass**: Profile saved successfully, data persists on page.
**Fail**: Validation error or server error.

---

### TEST P2-10: Address Management

**Goal**: Verify address list loads.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/account/addresses` | Address management page |
| 2 | `browser_snapshot` | Read the page | Should show at least the seeded default address with "Default" badge |

**Pass**: Address displayed correctly.
**Fail**: Empty address list when one should exist.

---

### TEST P2-11: Order History

**Goal**: Verify customer can see their orders.

**Precondition**: Customer has placed at least one order (from P1-01).

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/account/orders` | Order history page |
| 2 | `browser_snapshot` | Read the page | Should show order(s) with order codes, dates, statuses, amounts |
| 3 | `browser_click` | Click on the first order | Navigate to order detail |
| 4 | `browser_snapshot` | Read order detail | Should show full order breakdown: items, quantities, prices, shipping info, status timeline |

**Pass**: Orders listed, detail page shows complete info.
**Fail**: Empty list or error.

---

### TEST P2-12: Wishlist

**Goal**: Verify wishlist add/remove.

**Precondition**: Logged in as customer.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/product/eclipse` | Product page for Eclipse |
| 2 | `browser_click` | Click the wishlist/heart icon | Item added to wishlist |
| 3 | `browser_snapshot` | Read the page | Toast confirmation or heart icon filled/toggled |
| 4 | `browser_navigate` | Go to `http://localhost:8080/wishlist` | Wishlist page |
| 5 | `browser_snapshot` | Read the page | Should show "Eclipse" in the wishlist |

**Pass**: Product appears in wishlist.
**Fail**: Wishlist empty or error on add.

---

## Phase 4: Role-Based Access Control (P2)

---

### TEST P2-13: Staff — Dashboard Access (Limited Sidebar)

**Goal**: Verify staff can access the dashboard but sees limited navigation.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | — | Login as staff (`staff` / `staff123`) | Logged in |
| 2 | `browser_navigate` | Go to `http://localhost:8080/dashboard` | Dashboard loads |
| 3 | `browser_snapshot` | Read sidebar navigation | **Should show**: Dashboard, Products, Orders, Customers, Inventory. **Should NOT show**: Categories, Vouchers, Suppliers, Staff, Reports, Settings, Content, Marketing, Audit Logs |
| 4 | `browser_take_screenshot` | Capture sidebar | Visual proof of limited nav |

**Pass**: Only permitted sections visible in sidebar.
**Fail**: Admin-only sections visible to staff, or dashboard access denied entirely.

---

### TEST P2-14: Staff — Cannot Access Admin-Only Pages

**Goal**: Verify role restrictions are enforced.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | — | Logged in as staff | |
| 2 | `browser_navigate` | Go to `http://localhost:8080/dashboard/vouchers` | Should be blocked |
| 3 | `browser_snapshot` | Read the page | Access denied message, or redirect away from the page |
| 4 | `browser_navigate` | Go to `http://localhost:8080/dashboard/settings` | Should be blocked |
| 5 | `browser_snapshot` | Read the page | Same — access denied or redirect |

**Pass**: Staff cannot view admin-only pages.
**Fail**: Staff can see admin-only content (vouchers, settings, etc.).

---

### TEST P2-15: Unauthenticated User — Redirect to Login

**Goal**: Verify protected routes redirect unauthenticated users to login.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_evaluate` | Run `localStorage.removeItem('accessToken')` to clear auth | Token removed |
| 2 | `browser_navigate` | Go to `http://localhost:8080/account` | Should redirect |
| 3 | `browser_snapshot` | Read the page | Should be on `/signin` page |

**Pass**: Redirected to sign-in.
**Fail**: Account page loads for unauthenticated user.

---

### TEST P2-16: Customer — Cannot Access Admin Dashboard

**Goal**: Verify CUSTOMER role cannot access the admin dashboard.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | — | Login as customer (`customer1` / `customer123`) | Logged in |
| 2 | `browser_navigate` | Go to `http://localhost:8080/dashboard` | Should be blocked |
| 3 | `browser_snapshot` | Read the page | Access denied or redirected to `/` |

**Pass**: Customer blocked from admin area.
**Fail**: Customer sees the admin dashboard.

---

## Phase 5: Navigation and Static Pages (P3)

---

### TEST P3-01: Footer Links

**Goal**: Verify footer navigation works.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/privacy-policy` | Privacy policy page |
| 2 | `browser_snapshot` | Read the page | Privacy policy content renders |
| 3 | `browser_navigate` | Go to `http://localhost:8080/terms-of-service` | Terms page |
| 4 | `browser_snapshot` | Read the page | Terms content renders |

**Pass**: Static pages render content.
**Fail**: 404 or blank pages.

---

### TEST P3-02: About Pages

**Goal**: Verify about section pages render.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/about/our-story` | Our Story page |
| 2 | `browser_snapshot` | Read the page | Content renders |
| 3 | `browser_navigate` | Go to `http://localhost:8080/about/size-guide` | Size Guide |
| 4 | `browser_snapshot` | Read the page | Size chart content renders |
| 5 | `browser_navigate` | Go to `http://localhost:8080/about/faq` | FAQ page |
| 6 | `browser_snapshot` | Read the page | FAQ content renders |

**Pass**: All about pages render with content.
**Fail**: Any page shows error or 404.

---

### TEST P3-03: 404 Page

**Goal**: Verify non-existent routes show a proper 404 page.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | `browser_navigate` | Go to `http://localhost:8080/this-page-does-not-exist` | 404 page |
| 2 | `browser_snapshot` | Read the page | Should show NotFound component with a "go back home" link |

**Pass**: Custom 404 page rendered with navigation option.
**Fail**: Blank page, React error, or incorrect page shown.

---

### TEST P3-04: Logout

**Goal**: Verify logout clears session completely.

| Step | MCP Tool | Action | Expected Result |
|---|---|---|---|
| 1 | — | Login as any user first | Logged in |
| 2 | `browser_click` | Click the user icon/avatar in the header to open menu | User dropdown menu opens |
| 3 | `browser_click` | Click "Dang xuat" (Logout) | Logs out |
| 4 | `browser_evaluate` | Run `localStorage.getItem('accessToken')` | Returns `null` |
| 5 | `browser_snapshot` | Read the navigation | Should show sign-in/sign-up links instead of user menu |

**Pass**: Token cleared, UI updated to logged-out state.
**Fail**: Token persists or UI still shows logged-in state.

---

## Important Notes

### 1. No Test Files Needed
You run these tests by asking Claude Code: "Run test P0-03" and it uses MCP Playwright tools directly. No `.test.ts` files to write.

### 2. Vietnamese UI Text
The app uses Vietnamese. Common button/link labels:
- "Dang nhap" = Sign in
- "Dang ky" = Sign up
- "Dang xuat" = Logout
- "Them vao gio hang" = Add to cart
- "Thanh toan" = Checkout / Pay
- "Ap dung" = Apply (voucher)
- "Them san pham" = Add product
- "Gui duyet" = Submit for approval
- "Duyet" = Approve

### 3. No `data-testid` Attributes
MCP Playwright will locate elements by their accessible role (button, link, textbox), visible text, or CSS selectors like `#username`, `#password`.

### 4. State Carries Between Tests
If you run P0-09 (add to cart) and then P1-01 (checkout), the cart items persist. Tests are designed to build on each other.

### 5. To Reset State
- Clear localStorage: `browser_evaluate` with `localStorage.clear()`
- Reset database: Run `cd backend && npm run prisma:migrate:reset && npm run prisma:seed` in terminal

### 6. Screenshots
Every `browser_take_screenshot` call saves a visual image. These serve as proof of what the test saw at that moment.

### 7. If a Test Fails
- Check the `browser_snapshot` output for error messages
- Take a screenshot with `browser_take_screenshot` for debugging
- Check the browser console with `browser_console_messages` for JavaScript errors
- Check network requests with `browser_network_requests` for failed API calls

---

## Test Execution Results (2026-03-22)

### Overall Score: 39/40 PASS, 1 PARTIAL

### P0 — Show-Stoppers: 10/10 PASS

| ID | Test | Result | Notes |
|---|---|---|---|
| P0-01 | Backend health check | PASS | `{"status":"ok"}` returned |
| P0-02 | Homepage loads | PASS | Hero, nav, featured products all render |
| P0-03 | Admin login (happy path) | PASS | Token stored, redirected to homepage |
| P0-04 | Login wrong credentials | PASS | Error toast displayed, stays on signin |
| P0-05 | Customer login | PASS | Redirected to homepage |
| P0-06 | Staff login | PASS | Redirected to homepage |
| P0-07 | Browse product catalog | PASS | Product cards with images, names, prices |
| P0-08 | Product detail page | PASS | Name, price, variant selectors, add-to-cart button |
| P0-09 | Add to cart | PASS | Toast confirmation, item in cart page |
| P0-10 | Cart operations | PASS | Quantity +/- works, subtotal updates |

### P1 — Core Journeys: 10/10 PASS

| ID | Test | Result | Notes |
|---|---|---|---|
| P1-01 | Complete checkout (COD) | PASS | Order placed, confirmation page with order code |
| P1-02 | Voucher application | PASS | WELCOME10 applied, 10% discount shown |
| P1-03 | Product search | PASS | Search results show matching products |
| P1-04 | Sign up new account | PASS | Registered, redirected to signin |
| P1-05 | Admin dashboard | PASS | KPI cards + charts render |
| P1-06 | Admin product list | PASS | Seeded products listed with statuses |
| P1-07 | Admin create product | PASS | "Demo Ring" created with DRAFT status |
| P1-08 | Product status workflow | PASS | DRAFT → PENDING_APPROVAL → ACTIVE |
| P1-09 | Admin order management | PASS | **After 2 bug fixes** — detail loads, status PENDING → CONFIRMED |
| P1-10 | Admin categories | PASS | 4 seeded categories displayed |

### P2 — Secondary Features: 15/16 PASS, 1 PARTIAL

| ID | Test | Result | Notes |
|---|---|---|---|
| P2-01 | Admin customers | PASS | User list with names and emails |
| P2-02 | Admin inventory | PASS | Stock levels displayed |
| P2-03 | Admin vouchers | PASS | WELCOME10 visible with correct details |
| P2-04 | Admin suppliers | PASS | "VN Jewelry Supply Co." displayed |
| P2-05 | Admin reports | PASS | Charts and analytics sections render |
| P2-06 | Admin settings | PASS | Settings page renders |
| P2-07 | Admin audit logs | PASS | Log entries displayed |
| P2-08 | Account dashboard | PASS | Sidebar nav with all sections |
| P2-09 | Edit profile | PASS | Phone updated, success toast |
| P2-10 | Address management | PASS | Seeded address with "Default" badge |
| P2-11 | Order history | PASS | Orders listed with codes, dates, statuses |
| P2-12 | Wishlist | **PARTIAL** | Wishlist page works, but add-to-wishlist button not wired on product pages |
| P2-13 | Staff dashboard access | PASS | Limited sidebar (5 items vs admin's 12) |
| P2-14 | Staff blocked from admin pages | PASS | Access denied on /dashboard/vouchers |
| P2-15 | Unauthenticated → redirect | PASS | Redirected to /signin |
| P2-16 | Customer blocked from admin | PASS | Blocked from /dashboard |

### P3 — Polish: 4/4 PASS

| ID | Test | Result | Notes |
|---|---|---|---|
| P3-01 | Footer links | PASS | Privacy Policy + Terms of Service render full Vietnamese content |
| P3-02 | About pages | PASS | Our Story, Size Guide (with ring chart), FAQ (17 questions, search, filters) |
| P3-03 | 404 page | PASS | "404" + "Rất tiếc! Không tìm thấy trang" + home link |
| P3-04 | Logout | PASS | Toast "Đã đăng xuất thành công", token cleared, UI updated |

---

### Bugs Found & Fixed During Testing

#### Bug 1: React hooks order violation in AdminOrders.tsx
- **Symptom**: "Rendered more hooks than during the previous render" crash when opening order detail
- **Root cause**: `usePermission()` hook called after `if (!order) return null` — when order transitions from null to non-null, React sees different hook count
- **Fix**: Moved `usePermission()` before the early return
- **File**: `src/pages/admin/AdminOrders.tsx` (line ~119)

#### Bug 2: Field name mismatch in admin order status update
- **Symptom**: 400 error on `PUT /api/orders/:id/status`
- **Root cause**: Frontend `adminService.ts` sent `{ orderStatus, staffNote }` but backend Zod schema expects `{ status, note }`
- **Fix**: Changed field names to match backend validation
- **File**: `src/services/adminService.ts` (line ~397)

---

### Known Limitations

1. **P2-12 Wishlist**: The wishlist page (`/wishlist`) renders correctly, but the add-to-wishlist heart button on product detail and category pages is not yet connected to the wishlist store. Users can only manage existing wishlist items, not add new ones from product pages.
