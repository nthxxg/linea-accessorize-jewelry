# Remaining Missing UI Modules — Loveable Prompts

**Project:** Linea Accessorize Jewelry — Women's Jewelry E-Commerce
**Last Updated:** 2026-03-08
**Purpose:** Provide copy-pasteable Loveable prompts for the 17 additional UI modules identified in `docs/remaining-missing-ui-modules.md`.

---

## Summary Table

| # | Module | Route / Location | Priority | Status |
|---|---|---|---|---|
| 1 | Social Login (Google/Facebook) | `/signin`, `/signup` | High | ❌ Missing |
| 2 | Search Autocomplete / Suggestions | `<Header />` search input | High | ❌ Missing |
| 3 | Search History | `<Header />` search input | Medium | ❌ Missing |
| 4 | Product Comparison | `/compare` | Low | ❌ Missing |
| 5 | Report Inappropriate Reviews | `/product/:productId` | Medium | ❌ Missing |
| 6 | Reorder from Previous Orders | `/account/orders`, `/account/orders/:orderId` | High | ❌ Missing |
| 7 | FAQ Page | `/about/faq` | Low | ❌ Missing |
| 8 | Shopping Guide Page | `/about/shopping-guide` | Low | ❌ Missing |
| 9 | Blog / News Section | `/blog`, `/blog/:slug` | Low | ❌ Missing |
| 10 | Print Invoices / Delivery Slips / Labels | `/admin/orders` | High | ❌ Missing |
| 11 | Report Export (Excel/PDF/CSV) | `/admin/reports` | High | ❌ Missing |
| 12 | Product Approval Workflow | `/admin/products` | Medium | ❌ Missing |
| 13 | Customer Marketing Tools | `/admin/marketing` | Low | ❌ Missing |
| 14 | Payment Gateway Configuration | `/admin/settings` (payment tab) | Medium | ❌ Missing |
| 15 | Shipping Configuration | `/admin/settings` (shipping tab) | Medium | ❌ Missing |
| 16 | Email Template Management | `/admin/settings` (email tab) | Low | ❌ Missing |
| 17 | Audit / Activity Logs Viewer | `/admin/audit-logs` | Medium | ❌ Missing |

---

## Customer-Facing Features (Modules 1–9)

---

### Module 1 — Social Login Buttons (`/signin`, `/signup`)

**What it does:** Adds Google and Facebook OAuth buttons to the existing sign-in and sign-up forms. Renders as a standalone `SocialLoginButtons` component that drops into both forms below a "or" separator.

**Key components:**
- `Button` — styled for Google (white bg, dark text, Google "G" icon) and Facebook (blue #1877F2 bg, white text, Facebook icon)
- `Separator` — with "or continue with" text between the regular form and social buttons
- Lucide icons for social providers (or inline SVGs for brand accuracy)

**UI flow:**
1. User opens Sign In or Sign Up page
2. Below the email/password form, a `Separator` reads "or continue with"
3. Two full-width buttons: "Continue with Google" and "Continue with Facebook"
4. Clicking either shows a loading spinner on the button (simulating OAuth redirect)

**Loveable prompt:**

```
Build a Social Login Buttons component for a women's jewelry e-commerce app.
This is a standalone reusable component that will be inserted into existing
SignIn and SignUp forms below the password field.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury aesthetic. Light background (#FAFAFA),
warm gold accents (#C9A96E), dark text (#1A1A1A). Font: serif for headings,
sans-serif for body. Soft shadows, rounded corners (rounded-2xl).

Layout: This is a standalone component to insert into an existing page.
No Header/Footer needed — just the component itself.

Component structure:
1. Separator with centered text "or continue with" (muted text, thin lines)
2. Two full-width Buttons stacked vertically (gap-3):

   a. "Continue with Google" Button:
      - White background, dark border (#E5E7EB), dark text
      - Google "G" logo SVG icon (multicolor) on the left (20px)
      - Hover: subtle gray-50 background
      - Full width, h-11, rounded-xl

   b. "Continue with Facebook" Button:
      - Blue background (#1877F2), white text
      - Facebook "f" logo SVG icon (white) on the left (20px)
      - Hover: darker blue (#1565C0)
      - Full width, h-11, rounded-xl

3. Below buttons: small muted text centered:
   "By continuing, you agree to our Terms of Service and Privacy Policy"
   with gold-colored links for "Terms of Service" and "Privacy Policy"

Behavior:
- Clicking either button shows a spinner replacing the icon (loading state)
- Loading state disables both buttons simultaneously
- After 2s simulated delay, show a Toast "OAuth login is not yet configured"
- Component accepts an optional `onGoogleLogin` and `onFacebookLogin` callback prop

Data shape:
interface SocialLoginButtonsProps {
  onGoogleLogin?: () => void;
  onFacebookLogin?: () => void;
  isLoading?: boolean;
}

Export the component as `SocialLoginButtons`.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the component file** — `src/components/auth/SocialLoginButtons.tsx`
   - Follows the existing pattern from `signin-form.tsx` and `signup-form.tsx`

2. **Insert into SignIn form** — `src/components/auth/signin-form.tsx`
   - Add `<SocialLoginButtons />` below the sign-in `<Button>` and above the "Don't have an account?" link

3. **Insert into SignUp form** — `src/components/auth/signup-form.tsx`
   - Same placement pattern as sign-in

4. **Wire to backend** — when OAuth is configured, replace mock callbacks with `authService.socialLogin('google')` / `authService.socialLogin('facebook')` from `src/services/authService.ts`

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/SignInPage.tsx` | Page wrapper — renders `SignInForm` (line 1) |
| `src/pages/SignUpPage.tsx` | Page wrapper — renders `SignUpForm` (line 1) |
| `src/components/auth/signin-form.tsx` | Target: insert `<SocialLoginButtons />` below password form |
| `src/components/auth/signup-form.tsx` | Target: insert `<SocialLoginButtons />` below password form |
| `src/services/authService.ts` | Future: add `socialLogin()` method |

---

### Module 2 — Search Autocomplete / Suggestions (`<Header />`)

**What it does:** Replaces the current basic search overlay in the header with a rich autocomplete dropdown. As the user types, it shows product suggestions (with thumbnails), category matches, and popular search terms — using the shadcn `Command` palette pattern.

**Key components:**
- `Command`, `CommandInput`, `CommandList`, `CommandGroup`, `CommandItem`, `CommandEmpty` — shadcn Command palette
- Product thumbnail + name + price in suggestion rows
- Category badges
- Popular search pills

**UI flow:**
1. User clicks search icon in the header (existing behavior at Navigation.tsx line 244)
2. Full-width search overlay opens (existing behavior at Navigation.tsx line 337)
3. As user types (300ms debounce), dropdown shows 3 grouped sections:
   - Products (up to 5 matches): thumbnail + name + price
   - Categories (up to 3 matches): folder icon + category name
   - Popular Searches (static): trending/clock icon + term
4. Keyboard navigation with ↑↓ arrows, Enter to select
5. Selecting a product navigates to `/product/:id`
6. Selecting a category navigates to `/category/:slug`
7. Pressing Enter on text navigates to `/search?q=...`

**Loveable prompt:**

```
Build a Search Autocomplete component for a women's jewelry e-commerce app.
This replaces an existing search overlay in the site header.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury aesthetic. Light background (#FAFAFA),
warm gold accents (#C9A96E), dark text (#1A1A1A). Font: serif for headings,
sans-serif for body. Soft shadows, rounded corners (rounded-2xl).

Layout: This is a standalone component to insert into an existing page.
It renders as a full-width dropdown panel below the navigation bar.

Component structure (using ShadcnUI Command palette):

1. Search Input:
   - CommandInput with placeholder "Search jewelry, categories..."
   - Search icon (lucide) on the left, X clear button on right when text exists
   - Gold border on focus (#C9A96E), rounded-xl
   - Full width, h-12

2. Dropdown panel (CommandList, max-height 400px, scrollable):
   Visible after 1+ characters typed (300ms debounce).

   Section A — "Products" (CommandGroup):
   Up to 5 matching products. Each CommandItem row:
   - Left: product thumbnail (40x40, rounded, object-cover)
   - Center: product name (bold, keyword highlighted in gold) + brand (muted, small)
   - Right: price in gold color (₫ formatted)
   - Hover: light gold background (#FDF8F0)

   Section B — "Categories" (CommandGroup):
   Up to 3 matching categories. Each CommandItem:
   - Folder icon (lucide, muted) + category name
   - Right: product count badge (outline)

   Section C — "Popular Searches" (CommandGroup):
   4 static terms. Each CommandItem:
   - TrendingUp icon (lucide, muted) + search term text
   - Shown always (even before typing, as default content)

3. Empty state (CommandEmpty):
   - "No results found for '[query]'" + muted hint "Try different keywords"

4. Footer row (below CommandList):
   - "Press Enter to search for '[query]'" — muted text, gold "Enter" kbd badge

Behavior:
- 300ms debounce on input change before filtering mock data
- Keyboard navigation: ↑↓ to move between items, Enter to select
- Selecting a product item logs `console.log('Navigate to product', productId)`
- Selecting a category logs `console.log('Navigate to category', categorySlug)`
- Pressing Enter on text input logs `console.log('Search for', query)`
- Escape key or clicking outside closes the dropdown
- Show skeleton loaders (3 rows) during the 300ms debounce "loading" state

Data shape (mock):
interface SearchSuggestion {
  id: string;
  type: 'product' | 'category' | 'popular';
  name: string;
  brand?: string;
  price?: number;
  imageUrl?: string;
  slug?: string;
  productCount?: number;
}

Provide at least 8 mock products, 5 categories, and 4 popular terms.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the component file** — `src/components/header/SearchAutocomplete.tsx`

2. **Replace existing search overlay** — in `src/components/header/Navigation.tsx`
   - Lines 337–375 currently render a basic search overlay with a plain Input and "Popular Searches" pills
   - Replace this block with `<SearchAutocomplete isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />`

3. **Install shadcn Command component** if not already present — `npx shadcn@latest add command`

4. **Wire to backend** — replace mock data with `productService.searchProducts(query)` from `src/services/productService.ts`

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/components/header/Navigation.tsx` | Target: replace search overlay (lines 337–375) |
| `src/services/productService.ts` | Future: `searchProducts(query)` for real data |
| `src/components/ui/command.tsx` | shadcn Command palette (may need to install) |

---

### Module 3 — Search History (`<Header />`)

**What it does:** Persists recent search queries in `localStorage` and displays them in the autocomplete dropdown when the search input is empty. Users can clear individual items or all history at once.

**Key components:**
- `CommandGroup` — "Recent Searches" section in the Command palette from Module 2
- Clock icon per history item
- "Clear All" button
- `localStorage` under key `linea-search-history`

**UI flow:**
1. User opens search — if input is empty, "Recent Searches" group shows (above "Popular Searches")
2. Each recent item: Clock icon + query text + × remove button (right)
3. Group header: "Recent Searches" + "Clear All" link (gold text)
4. Clicking a recent item fills the search input and triggers search
5. Max 8 recent searches stored (FIFO)
6. On search submit, the query is saved to localStorage

**Loveable prompt:**

```
Build a Search History component for a women's jewelry e-commerce app.
This integrates into an existing Search Autocomplete (Command palette) dropdown,
adding a "Recent Searches" section when the input is empty.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury aesthetic. Light background (#FAFAFA),
warm gold accents (#C9A96E), dark text (#1A1A1A). Font: serif for headings,
sans-serif for body. Soft shadows, rounded corners (rounded-2xl).

Layout: This is a standalone component to insert into an existing page.
It renders inside a Command palette dropdown as an additional CommandGroup.

Component structure:

1. "Recent Searches" CommandGroup:
   - Group heading row: "Recent Searches" label (left, muted uppercase small text)
     + "Clear All" button (right, gold text, ghost, small) — clears all history
   - Shown ONLY when search input is empty AND history has items
   - Up to 8 recent search items. Each CommandItem:
     - Left: Clock icon (lucide, 16px, muted gray)
     - Center: search query text
     - Right: X icon button (16px, muted, hover red) — removes single item
     - Hover: light gold background (#FDF8F0)
   - Clicking the item text fills the search input with that query

2. localStorage integration:
   - Key: "linea-search-history"
   - Store as JSON array of strings: ["gold ring", "pearl necklace", ...]
   - Max 8 items — newest first, deduplicated (move to top if repeated)
   - Expose a custom hook: `useSearchHistory()`

Hook API:
```tsx
function useSearchHistory() {
  return {
    history: string[];          // current history items
    addSearch: (query: string) => void;   // add/move to top
    removeSearch: (query: string) => void; // remove single
    clearHistory: () => void;             // clear all
  }
}
```

Behavior:
- On mount, reads from localStorage
- On addSearch, deduplicates and prepends (max 8)
- On removeSearch, removes the item and updates localStorage
- On clearHistory, removes all items and updates localStorage
- "Clear All" shows a subtle fade-out animation on the list

Data shape:
No additional interfaces needed — history is a string array.

Pre-populate mock localStorage with:
["gold ring", "pearl necklace", "diamond earrings", "silver bracelet", "rose gold"]

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the hook** — `src/hooks/useSearchHistory.ts`
   - Custom React hook wrapping `localStorage` read/write with `linea-search-history` key

2. **Create the component** — `src/components/header/SearchHistory.tsx`
   - Renders a `CommandGroup` with recent search items

3. **Integrate into SearchAutocomplete** — `src/components/header/SearchAutocomplete.tsx`
   - Import `useSearchHistory` and `SearchHistory`
   - When input is empty, render `<SearchHistory />` group above "Popular Searches"
   - On search submit (Enter key), call `addSearch(query)`

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/components/header/SearchAutocomplete.tsx` | Target: insert SearchHistory CommandGroup when input empty |
| `src/components/header/Navigation.tsx` | Parent: calls SearchAutocomplete |
| `src/hooks/useSearchHistory.ts` | New: custom hook for localStorage history |

---

### Module 4 — Product Comparison (`/compare`)

**What it does:** Side-by-side comparison of 2–4 products in a horizontal scroll table. Users can add products via a search dialog and compare attributes like price, material, rating, and brand.

**Key components:**
- Horizontal scroll `Table` — product columns, attribute rows
- `Command` dialog — search and add products to compare
- `Button` — add/remove product columns
- Product image, name, price per column header

**UI flow:**
1. User lands on `/compare` (empty or with pre-selected products from query params)
2. Table shows columns for each product, rows for each attribute
3. "Add Product" button (max 4) opens a Command search dialog
4. User can remove a product column with × button on its header
5. Empty state when no products added

**Loveable prompt:**

```
Build a Product Comparison page for a women's jewelry e-commerce app.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury aesthetic. Light background (#FAFAFA),
warm gold accents (#C9A96E), dark text (#1A1A1A). Font: serif for headings,
sans-serif for body. Soft shadows, rounded corners (rounded-2xl).

Layout: Header + main content + Footer (build Header and Footer as simple
placeholder bars — the real ones will be swapped in).

Page header: "Compare Products" (serif h1) + muted subtitle
"Select up to 4 products to compare side by side"

Comparison table (horizontal scrollable on mobile):
- Rendered as a Card containing a Table
- First column: attribute labels (sticky left, 180px, gray-50 bg)
- Product columns (2–4): each 220px wide

Product column header:
- × remove button (top-right, muted, hover red)
- Product image (120x120, rounded-xl, object-cover, centered)
- Product name (bold, 2-line truncate)
- Price in gold color (₫ formatted)
- "Add to Cart" Button (gold, small, full width)

Attribute rows (alternating white/gray-50 backgrounds):
1. Brand — text
2. Category — Badge (outline)
3. Material — text
4. Color — small color swatch circle + text
5. Weight — text with "g" unit
6. Rating — star icons (filled gold) + numeric (e.g., "4.5/5")
7. Reviews — count
8. Stock — "In Stock" (green) / "Out of Stock" (red)
9. Description — 3-line truncate, muted text

"Add Product" column:
- When fewer than 4 products selected, show an empty column with:
  - Dashed border (gold), rounded-xl
  - Large Plus icon (gold, centered)
  - "Add Product" text below icon
  - Clicking opens a Command Dialog

Add Product Command Dialog:
- CommandInput: "Search products to compare..."
- CommandList: up to 10 products, each row shows:
  - Thumbnail (32x32) + product name + price
- Selecting adds the product to the comparison table
- Already-added products shown as disabled with "Already comparing" badge

Empty state (no products at all):
- Centered: large Scale icon (lucide, muted)
- "Start Comparing" (serif h2)
- "Add products to compare their features side by side"
- "Add Your First Product" Button (gold)

Data shape (mock):
interface CompareProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  imageUrl: string;
  material: string;
  color: string;
  weight: number;
  rating: number;
  reviewCount: number;
  stockQuantity: number;
  description: string;
}

Provide 6 mock products (user can add up to 4 at a time).

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the page file** — `src/pages/ComparePage.tsx`

2. **Register the route** — add `<Route path="/compare" element={<ComparePage />} />` in `src/App.tsx`

3. **Optionally support query params** — `?ids=abc,def` to pre-load products from product cards' "Compare" button (future enhancement)

4. **Wire to backend** — replace mock products with `productService.getProducts({ ids })` when ready

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/App.tsx` | Add `/compare` route |
| `src/services/productService.ts` | Future: `getProducts({ ids })` for real data |
| `src/components/ui/command.tsx` | Command dialog for adding products |

---

### Module 5 — Report Inappropriate Reviews (`/product/:productId`)

**What it does:** Adds a "Report" button (flag icon) to each review on the product detail page. Clicking opens a dialog where users select a reason and optionally add details.

**Key components:**
- `Dialog` — report form
- `RadioGroup` — predefined report reasons
- `Textarea` — optional additional details
- `Button` — flag icon trigger on each review

**UI flow:**
1. Each review shows a small flag icon button (top-right or next to helpful/unhelpful)
2. Clicking opens a `ReportReviewDialog`
3. User selects a reason from RadioGroup
4. Optionally types additional details in Textarea
5. Submit shows loading, then success toast "Report submitted. Thank you."
6. The flag icon changes to a muted "Reported" state for that review

**Loveable prompt:**

```
Build a Report Review Dialog component for a women's jewelry e-commerce app.
This is a small flag-icon trigger button + Dialog that appears on each product
review, allowing users to report inappropriate content.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury aesthetic. Light background (#FAFAFA),
warm gold accents (#C9A96E), dark text (#1A1A1A). Font: serif for headings,
sans-serif for body. Soft shadows, rounded corners (rounded-2xl).

Layout: This is a standalone component to insert into an existing page.
No Header/Footer needed.

Component structure:

1. Trigger button (inline, placed next to each review):
   - Flag icon (lucide, 16px, muted gray)
   - Ghost button variant, small size (h-8 w-8)
   - Tooltip: "Report this review"
   - Hover: red color
   - If already reported: flag icon filled, muted, disabled, Tooltip "Already reported"

2. Report Dialog (max-width 440px):
   - Header: "Report Review" (serif h3) + muted text "Help us maintain a safe community"
   - Review preview: small Card showing reviewer name + star rating + first line of review text (truncated)

   - Reason selection (RadioGroup, required):
     - "Spam or advertising"
     - "Inappropriate or offensive content"
     - "Fake or misleading review"
     - "Harassment or bullying"
     - "Other"
   Each RadioGroupItem: radio circle + label text. Selected: gold radio fill.

   - Additional details (Textarea, optional):
     - Placeholder: "Provide more context about your report..."
     - 3 rows, max 500 chars
     - Character count: "X / 500" bottom-right

   - Footer: "Cancel" Button (ghost) + "Submit Report" Button (gold)

Behavior:
- Submit is disabled until a reason is selected
- Clicking "Submit Report" shows spinner on button (1.5s simulated delay)
- On success: Dialog closes, Toast "Report submitted. Thank you for helping keep our community safe." (green)
- Trigger button changes to "Reported" state (filled flag, disabled)
- On error: Toast "Something went wrong. Please try again." (red)

Data shape:
interface ReportReviewData {
  reviewId: string;
  reason: 'spam' | 'inappropriate' | 'fake' | 'harassment' | 'other';
  details?: string;
}

interface ReportReviewDialogProps {
  reviewId: string;
  reviewerName: string;
  rating: number;
  reviewText: string;
  isReported?: boolean;
  onReport?: (data: ReportReviewData) => void;
}

Export the component as `ReportReviewDialog`.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the component file** — `src/components/product/ReportReviewDialog.tsx`

2. **Integrate into reviews section** — in the product detail reviews list (likely in a component under `src/components/product/`)
   - Add `<ReportReviewDialog reviewId={review.id} ... />` next to each review's helpful/unhelpful buttons

3. **Wire to backend** — create `reviewService.reportReview(data)` API call

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/ProductDetail.tsx` | Parent page — renders product info and reviews |
| `src/components/product/` | Likely contains review list component — insert trigger here |
| `src/services/productService.ts` | Future: add `reportReview()` method |

---

### Module 6 — Reorder from Previous Orders (`/account/orders`)

**What it does:** Adds a "Reorder" button on the order history list and order detail page. Clicking opens a confirmation dialog showing the items, then adds all items back into the cart using `useCartStore.addItem`.

**Key components:**
- `Button` — "Reorder" trigger (with RefreshCw icon)
- `AlertDialog` — confirmation with item thumbnail list
- `useCartStore` — `addItem` integration

**UI flow:**
1. "Reorder" button appears on each order row (history) and on the order detail page
2. Clicking opens an AlertDialog: "Reorder these items?"
3. Dialog shows a compact list of items from the order (thumbnail + name + qty)
4. Unavailable items (out of stock) shown with strikethrough + "Unavailable" badge
5. "Add to Cart" confirms — adds available items to cart via `useCartStore`
6. Success toast: "X items added to your cart"

**Loveable prompt:**

```
Build a Reorder Button component for a women's jewelry e-commerce app.
This adds a "Reorder" action to order history and order detail pages,
allowing users to re-add past order items to their cart.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury aesthetic. Light background (#FAFAFA),
warm gold accents (#C9A96E), dark text (#1A1A1A). Font: serif for headings,
sans-serif for body. Soft shadows, rounded corners (rounded-2xl).

Layout: This is a standalone component to insert into an existing page.
No Header/Footer needed.

Component structure:

1. Trigger Button:
   - Text: "Reorder" with RefreshCw icon (lucide, 16px) on left
   - Variant: outline, size: sm
   - Gold border and text color (#C9A96E)
   - Hover: gold background, white text

2. Confirmation AlertDialog (max-width 480px):
   - Title: "Reorder Items" (serif h3)
   - Description: "The following items will be added to your cart:"

   - Items list (ScrollArea, max-height 300px):
     Each item row (flex, gap-3, py-2, border-b):
     - Thumbnail (48x48, rounded, object-cover)
     - Center: product name (bold, 1-line truncate) + variant text (muted, small)
     - Right: "× qty" text (e.g., "× 2")
     - If out of stock: entire row has opacity-50, name has line-through,
       red "Unavailable" Badge replaces quantity

   - Summary line below list:
     "X of Y items available" — muted text
     If some unavailable: amber warning text "Unavailable items will be skipped"

   - Footer:
     "Cancel" Button (outline) + "Add to Cart" Button (gold)
     "Add to Cart" shows spinner during 1s simulated delay

Behavior:
- On "Add to Cart" click: iterate available items, call addItem for each
- Show Toast on success: "X items added to your cart" (green, with ShoppingCart icon)
- If ALL items are unavailable: "Add to Cart" button is disabled,
  text changes to "All items unavailable"
- Dialog closes after successful add

Data shape:
interface ReorderItem {
  productId: string;
  productName: string;
  variant?: string;
  imageUrl: string;
  quantity: number;
  price: number;
  discountPrice?: number;
  maxStock: number; // 0 = out of stock
}

interface ReorderButtonProps {
  orderId: string;
  orderNumber: string;
  items: ReorderItem[];
  onReorder?: (items: ReorderItem[]) => void;
}

Export the component as `ReorderButton`.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the component file** — `src/components/account/ReorderButton.tsx`
   - Import `useCartStore` from `@/stores/cartStore` and use its `addItem` method (signature: `addItem(item: Omit<CartItem, 'quantity'>, quantity?: number)`)

2. **Insert into OrderHistory page** — `src/pages/account/OrderHistory.tsx`
   - Desktop table: add `<ReorderButton />` next to "View Details" button (around lines 263–265)
   - Mobile cards: add below "View Details" button (around lines 292–294)

3. **Insert into OrderDetail page** — `src/pages/account/OrderDetail.tsx`
   - Add in the action buttons section (around line 394) alongside Cancel/Return buttons

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/account/OrderHistory.tsx` | Target: add ReorderButton in table row actions (lines 263–265) and mobile cards (lines 292–294) |
| `src/pages/account/OrderDetail.tsx` | Target: add ReorderButton in action buttons section (line 394+) |
| `src/stores/cartStore.ts` | `addItem(item, quantity)` method (lines 40–57) |

---

### Module 7 — FAQ Page (`/about/faq`)

**What it does:** Frequently Asked Questions page using the About sidebar layout. Organized into categorized accordion sections with a search filter at the top.

**Key components:**
- `AboutSidebar` — shared left sidebar navigation (reuse existing)
- `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent` — Q&A expandable sections
- `Input` — search/filter bar
- `Tabs` — category filter

**UI flow:**
1. Page renders with About sidebar (left) and FAQ content (right)
2. Search input at top filters Q&As by keyword match (client-side)
3. Category tabs: All | Orders & Shipping | Products | Payments | Account
4. Each category contains 4–5 Q&A pairs in an Accordion
5. Matching search highlights expand automatically

**Loveable prompt:**

```
Build a FAQ page for a women's jewelry e-commerce app.
This page uses the About section sidebar layout.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury aesthetic. Light background (#FAFAFA),
warm gold accents (#C9A96E), dark text (#1A1A1A). Font: serif for headings,
sans-serif for body. Soft shadows, rounded corners (rounded-2xl).

Layout: Header + two-column layout + Footer.
Left column: About section sidebar (240px, hidden on mobile).
Right column: FAQ content area (flex-1).

Sidebar links (reuse pattern):
- Our Story
- Sustainability
- Size Guide
- Customer Care
- FAQ (active — gold left border + gold text)
- Shopping Guide
- Store Locator

Main content:

1. Page header:
   - "Frequently Asked Questions" (serif h1)
   - Muted subtitle: "Find answers to common questions about our products and services"

2. Search bar:
   - Input with Search icon (left), placeholder "Search questions..."
   - Full width, rounded-xl, gold focus border
   - Filters all Q&A items in real-time (client-side text match)
   - Clear button (X icon) when text is present

3. Category Tabs:
   - All | Orders & Shipping | Products & Materials | Payments | Account & Returns
   - Active tab: gold underline + gold text

4. FAQ Accordion sections (per visible category):
   Each category section:
   - Category heading (serif h3, with icon)
   - Accordion (type="multiple"):
     Each AccordionItem:
     - Trigger: question text (bold, medium size)
     - Content: answer text (muted, with paragraph spacing)
     - Gold chevron rotation on open
     - Open item has left gold border (4px)

FAQ Content (mock — 4-5 per category):

Orders & Shipping:
- "How long does delivery take?" → "Standard delivery takes 3-5 business days..."
- "Can I track my order?" → "Yes, once your order ships..."
- "Do you ship internationally?" → "Currently we ship within Vietnam..."
- "What if my order is delayed?" → "If your order hasn't arrived..."

Products & Materials:
- "What materials do you use?" → "We use 18K gold, sterling silver..."
- "How do I find my ring size?" → "Visit our Size Guide page..."
- "Are your products hypoallergenic?" → "Most of our pieces are..."
- "Do you offer customization?" → "We offer engraving services..."

Payments:
- "What payment methods do you accept?" → "We accept COD, VNPay..."
- "Is my payment information secure?" → "All transactions are encrypted..."
- "Can I pay in installments?" → "We currently don't offer..."
- "How do refunds work?" → "Refunds are processed within..."

Account & Returns:
- "How do I create an account?" → "Click 'Sign Up' in the top..."
- "What is your return policy?" → "We accept returns within 30 days..."
- "How do I reset my password?" → "Click 'Forgot Password'..."
- "Can I delete my account?" → "Contact customer care to..."
- "How do I update my shipping address?" → "Go to My Addresses..."

Empty search state: "No questions match '[query]'" + "Try different keywords or browse categories above"

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the page file** — `src/pages/about/FAQ.tsx`
   - Follow the pattern from `src/pages/about/CustomerCare.tsx` (two-column flex, `AboutSidebar` + content)

2. **Register the route** — add `<Route path="faq" element={<FAQ />} />` inside the `/about` route group in `src/App.tsx`

3. **Update AboutSidebar** — if not already present, add "FAQ" link to the sidebar component

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/about/CustomerCare.tsx` | Pattern reference: sidebar layout (lines 16–21), Accordion usage (lines 50–104) |
| `src/components/about/AboutSidebar.tsx` | Reuse: shared sidebar — may need to add "FAQ" link |
| `src/App.tsx` | Add `/about/faq` route |

---

### Module 8 — Shopping Guide Page (`/about/shopping-guide`)

**What it does:** Educational page explaining how to shop, available payment options, shipping tiers, return policy, and jewelry care tips. Uses the About sidebar layout.

**Key components:**
- `AboutSidebar` — shared left sidebar
- Step cards — "How to Shop" numbered steps
- `Card` — payment method cards with icons
- `Table` — shipping tiers
- `Accordion` — care tips

**UI flow:**
1. Page renders with About sidebar and content sections
2. Content flows vertically: How to Shop → Payment Options → Shipping → Returns → Care Tips
3. Each section is visually distinct with icons and illustrations

**Loveable prompt:**

```
Build a Shopping Guide page for a women's jewelry e-commerce app.
This page uses the About section sidebar layout.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury aesthetic. Light background (#FAFAFA),
warm gold accents (#C9A96E), dark text (#1A1A1A). Font: serif for headings,
sans-serif for body. Soft shadows, rounded corners (rounded-2xl).

Layout: Header + two-column layout + Footer.
Left column: About section sidebar (240px, hidden on mobile).
Right column: Guide content area (flex-1).

Sidebar links (reuse pattern, "Shopping Guide" active with gold accent).

Main content sections:

Section 1 — "How to Shop" (numbered steps):
Heading: "How to Shop" (serif h2) + ShoppingBag icon (gold)
4 step cards in a 2×2 grid (responsive 1-col on mobile):
  Step 1: "Browse & Discover" — Search icon — "Explore our collections by category, material, or style."
  Step 2: "Select & Customize" — Heart icon — "Choose your size, add to cart or save to wishlist."
  Step 3: "Secure Checkout" — CreditCard icon — "Complete your order with our secure payment options."
  Step 4: "Enjoy & Share" — Gift icon — "Receive your jewelry beautifully packaged and ready to wear."

Each step card: Card with rounded-2xl, subtle shadow.
  - Top: gold circle (48px) with step number inside (white, bold)
  - Icon (lucide, gold, 24px) below number
  - Title (bold, medium)
  - Description (muted text)

Section 2 — "Payment Options":
Heading: "Payment Options" (serif h2) + Wallet icon
3 Cards in a row (responsive stack):
  a. "Cash on Delivery (COD)" — Banknote icon — "Pay when your order arrives. Available nationwide."
  b. "VNPay" — Smartphone icon — "Pay via VNPay e-wallet or linked bank account. Instant confirmation."
  c. "Credit/Debit Card" — CreditCard icon — "Visa, Mastercard accepted. Secured by Stripe."
Each card: icon (gold, 32px) + title (bold) + description (muted) + "Available" Badge (green outline)

Section 3 — "Shipping Information":
Heading: "Shipping Information" (serif h2) + Truck icon
Table (rounded-xl border):
  Columns: Method | Delivery Time | Cost | Free Shipping
  Rows:
  - Standard | 3–5 business days | ₫30,000 | Orders over ₫500,000
  - Express | 1–2 business days | ₫60,000 | Orders over ₫1,000,000
  - Same Day (HCMC only) | Same day | ₫100,000 | —

Below table: muted note "All orders are carefully packaged in our signature gift box."

Section 4 — "Returns & Exchanges":
Heading: "Returns & Exchanges" (serif h2) + RotateCcw icon
Content as a bulleted list inside a Card (rounded-2xl, light gold bg #FDF8F0):
  - "30-day return window for unworn items with original packaging"
  - "Free returns via our prepaid shipping label"
  - "Exchanges available for different sizes on the same product"
  - "Refunds processed within 5–7 business days to original payment method"
  - "Custom/engraved items are non-returnable"

Section 5 — "Jewelry Care Tips":
Heading: "Care Tips" (serif h2) + Sparkles icon
Accordion (type="multiple"):
  - "Storing Your Jewelry" → "Keep pieces in individual soft pouches or the original box..."
  - "Cleaning Gold Jewelry" → "Use warm water with mild soap and a soft-bristled brush..."
  - "Caring for Silver Pieces" → "Polish with a silver cloth regularly..."
  - "Avoiding Damage" → "Remove jewelry before swimming, showering, or exercising..."
  - "When to Seek Professional Care" → "If a stone becomes loose or a clasp breaks..."

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the page file** — `src/pages/about/ShoppingGuide.tsx`
   - Follow the same sidebar layout pattern as `CustomerCare.tsx`

2. **Register the route** — add `<Route path="shopping-guide" element={<ShoppingGuide />} />` inside the `/about` route group in `src/App.tsx`

3. **Update AboutSidebar** — add "Shopping Guide" link if not present

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/about/CustomerCare.tsx` | Pattern reference: sidebar layout, section structure |
| `src/components/about/AboutSidebar.tsx` | Reuse: add "Shopping Guide" link |
| `src/App.tsx` | Add `/about/shopping-guide` route |

---

### Module 9 — Blog / News Section (`/blog`, `/blog/:slug`)

**What it does:** Two new pages — a blog listing page with article cards grid and pagination, and a blog detail page with rich content display. Includes category filtering and related articles.

**Key components:**
- Article `Card` — image + title + excerpt + date + category badge
- Category filter pills
- `Pagination`
- Breadcrumb navigation (detail page)
- Related articles carousel

**UI flow (listing):**
1. Header image or banner area
2. Category filter pills: All | Collections | Style Tips | Behind the Scenes | Events
3. 3-column article grid (responsive: 2 tablet, 1 mobile)
4. Each article card: hero image, category badge, title, excerpt, date, read time
5. Pagination at bottom

**UI flow (detail):**
1. Breadcrumb: Blog > Category > Article Title
2. Hero image (full width)
3. Article metadata: category badge, date, read time, author avatar + name
4. Rich text body with headings, paragraphs, images, quotes
5. Tags row
6. Related articles carousel (3 cards)

**Loveable prompt:**

```
Build a Blog / News section with two pages for a women's jewelry e-commerce app:
1. Blog Listing page (/blog)
2. Blog Detail page (/blog/:slug)

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Clean, minimal, feminine luxury aesthetic. Light background (#FAFAFA),
warm gold accents (#C9A96E), dark text (#1A1A1A). Font: serif for headings,
sans-serif for body. Soft shadows, rounded corners (rounded-2xl).

Layout: Header + content + Footer for both pages.

=== PAGE 1: Blog Listing (/blog) ===

Section 1 — Page header (full width, light gold bg #FDF8F0):
- "Journal" (serif h1, centered) + "Stories, style tips, and behind-the-scenes moments" (muted)

Section 2 — Category filter:
- Row of pill buttons (rounded-full):
  All | Collections | Style Tips | Behind the Scenes | Events
- Active pill: gold bg (#C9A96E), white text
- Inactive pill: outline, hover gold border

Section 3 — Featured article (full width Card, first article only):
- Two-column layout: image left (60%) + content right (40%)
- Badge "Featured" (gold) + category badge (outline)
- Title (serif h2, bold), excerpt (3 lines), date, read time
- "Read More" link with ArrowRight icon (gold)

Section 4 — Article grid (3 columns desktop, 2 tablet, 1 mobile):
Each article Card:
- Hero image (aspect-video, object-cover, rounded-t-2xl)
- Category Badge (outline, top of content area)
- Title (serif h3, bold, 2-line truncate)
- Excerpt (muted, 2-line truncate)
- Footer row: Avatar (24px) + author name + "·" + date + "·" + "X min read"
- Hover: subtle shadow-lg lift transition

Pagination: 9 articles per page. Previous/Next + page numbers.

=== PAGE 2: Blog Detail (/blog/:slug) ===

Section 1 — Breadcrumb:
Blog > [Category] > [Article Title] (truncated)
Gold separator chevrons.

Section 2 — Article header:
- Category Badge (outline, gold) + date + "X min read"
- Title (serif h1, large)
- Author row: Avatar (40px) + author name (bold) + author title (muted)

Section 3 — Hero image:
- Full-width image, rounded-2xl, aspect-[16/7], object-cover

Section 4 — Article body (max-width 720px, centered):
Rich text content with:
- Paragraphs (serif, leading-relaxed, text-lg)
- H2 headings (serif, gold left border 4px)
- Block quotes (italic, gold left border, light gold bg)
- Inline images (rounded-xl, full width, caption below in muted italic)
- Bulleted lists

Section 5 — Tags row:
Row of tag Badges (outline, rounded-full): "Gold Jewelry", "Style Tips", "Summer 2026"

Section 6 — Share buttons row:
"Share this article" label + icon buttons: Link (copy URL), Facebook, Twitter/X
Copy URL shows Toast "Link copied to clipboard"

Section 7 — Related Articles:
"You May Also Like" (serif h2)
3 article cards in a row (same design as listing card, smaller).

Data shapes (mock):

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string; // HTML or markdown mock
  category: 'collections' | 'style-tips' | 'behind-the-scenes' | 'events';
  heroImageUrl: string;
  author: {
    name: string;
    avatarUrl: string;
    title: string;
  };
  tags: string[];
  readTimeMinutes: number;
  publishedAt: string;
  isFeatured?: boolean;
}

Provide 9 mock articles with realistic jewelry-related content.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create page files** — `src/pages/BlogListing.tsx` and `src/pages/BlogDetail.tsx`

2. **Register routes** in `src/App.tsx`:
   - `<Route path="/blog" element={<BlogListing />} />`
   - `<Route path="/blog/:slug" element={<BlogDetail />} />`

3. **Add navigation link** — add "Journal" or "Blog" link to `Header` navigation

4. **Wire to backend** — when CMS or blog API is ready, replace mock data

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/App.tsx` | Add `/blog` and `/blog/:slug` routes |
| `src/components/header/Navigation.tsx` | Add "Blog" nav link |

---

## Admin Features (Modules 10–17)

---

### Module 10 — Print Invoices / Delivery Slips / Shipping Labels (`/admin/orders`)

**What it does:** Adds a print actions dropdown to the admin orders page. Staff can print an invoice, delivery slip, or shipping label for any order. Opens a print-optimized preview dialog, then triggers `window.print()`.

**Key components:**
- `DropdownMenu` — print action choices (Invoice / Delivery Slip / Shipping Label)
- `Dialog` — print preview with `@media print` CSS
- `Button` — print trigger in dialog
- Print-optimized layout (hidden header/sidebar, clean typography)

**UI flow:**
1. New "Print" dropdown button on each order row's actions (or in the order detail Sheet)
2. DropdownMenu items: "Print Invoice" / "Print Delivery Slip" / "Print Shipping Label"
3. Selecting opens a Dialog with the formatted document preview
4. "Print" button in dialog triggers `window.print()` with print-specific CSS
5. Print CSS hides dialog chrome, shows only document content

**Loveable prompt:**

```
Build a Print Documents component for a women's jewelry e-commerce admin app.
This adds print functionality (Invoice, Delivery Slip, Shipping Label) to
the order management page. Renders inside existing AdminLayout.
Build only the content area.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Admin theme — white content area, clean typography.
Gold accent (#C9A96E) for branding elements in printed documents.

Layout: Renders inside existing AdminLayout. Build only the content area.

Component structure:

1. Print Actions DropdownMenu:
   Trigger: "Print" Button (outline, Printer icon left, ChevronDown right)
   Menu items:
   - FileText icon + "Invoice"
   - Package icon + "Delivery Slip"
   - Tag icon + "Shipping Label"

2. Print Preview Dialog (max-width 640px for invoice/slip, 400px for label):
   Header: "[Document Type] Preview" + close X
   Content: scrollable document preview (white bg, bordered)
   Footer: "Cancel" Button (ghost) + "Print" Button (gold, Printer icon)

3. Invoice template (inside dialog):
   - Company header: "LINEA JEWELRY" (serif, gold #C9A96E) + company address + phone + email
   - "INVOICE" title (right-aligned, large, uppercase)
   - Invoice details row: Invoice # (INV-2024-001) | Date | Due Date
   - Bill To section: customer name, address, phone, email
   - Items table:
     Columns: # | Description | Qty | Unit Price | Amount
     Rows: ordered items
     Footer rows: Subtotal | Shipping | Discount | Total (bold, gold)
   - Payment info: method + status
   - Footer: "Thank you for your purchase!" + return policy note

4. Delivery Slip template:
   - Company header (same)
   - "DELIVERY SLIP" title
   - Order # + Date
   - Ship To: recipient name, full address, phone
   - Items checklist table: # | Product Name | Variant | Qty | ☐ (checkbox column for manual check)
   - Special instructions area (if any)
   - Signature lines: "Received by: ___________" + "Date: ___________"

5. Shipping Label template (compact, 4×6 inch proportion):
   - FROM section: LINEA JEWELRY, warehouse address
   - TO section (large, bold): recipient name, full address, phone
   - Order # barcode placeholder (striped rectangle)
   - Handling instructions: "FRAGILE — Handle with Care" in red border box

@media print CSS:
- Hide dialog overlay, header, footer buttons
- Show only document content, full page width
- Set appropriate page margins
- Force background colors for gold elements

Behavior:
- "Print" button calls window.print()
- Dialog prevents body scroll when open
- Each document type renders appropriate template
- Documents use the order data passed as props

Data shape:
interface PrintableOrder {
  id: string;
  orderNumber: string;
  orderedAt: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
  };
  items: {
    productName: string;
    variant?: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  paymentMethod: 'COD' | 'VNPAY' | 'CARD';
  paymentStatus: 'paid' | 'pending' | 'refunded';
}

interface PrintDocumentsProps {
  order: PrintableOrder;
}

Export the component as `PrintDocuments`.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the component file** — `src/components/admin/PrintDocuments.tsx`

2. **Create print CSS** — add `@media print` styles in `src/index.css` or a dedicated `print.css`

3. **Integrate into AdminOrders** — `src/pages/admin/AdminOrders.tsx`
   - Add `<PrintDocuments />` to the order detail Sheet (drawer) actions area
   - Or add "Print" option to the row actions DropdownMenu

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/admin/AdminOrders.tsx` | Target: add PrintDocuments in order detail Sheet or row actions |
| `src/index.css` | Add `@media print` CSS rules |

---

### Module 11 — Report Export (Excel/PDF/CSV) (`/admin/reports`)

**What it does:** Adds functional export logic to the existing export button on the admin reports page. Opens a dialog to select format, date range, and data scope, then generates a downloadable file.

**Key components:**
- `Dialog` — export configuration form
- `Select` — format choice (Excel/CSV/PDF)
- Date range picker — from/to dates
- `Checkbox` — data scope selection
- Download via `URL.createObjectURL` with mock Blob

**UI flow:**
1. User clicks the existing "Export Report" button on AdminReports (line 234–236)
2. Export Dialog opens with configuration options
3. User selects format, date range, and which data sections to include
4. "Generate & Download" triggers mock file creation
5. File downloads via browser download (Blob + anchor click)
6. Success toast: "Report exported successfully"

**Loveable prompt:**

```
Build a Report Export Dialog component for a women's jewelry e-commerce admin app.
This adds export functionality to the existing reports page.
Renders inside existing AdminLayout. Build only the content area.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Admin theme — white content area. Gold accent (#C9A96E).

Layout: Renders inside existing AdminLayout. Build only the content area.
This is a Dialog component triggered by an existing "Export Report" button.

Dialog structure (max-width 480px):

1. Header: "Export Report" (bold h3) + Download icon
   Muted subtitle: "Configure and download your report data"

2. Format selection (Select dropdown):
   Label: "Export Format"
   Options:
   - "Excel (.xlsx)" — FileSpreadsheet icon
   - "CSV (.csv)" — FileText icon
   - "PDF (.pdf)" — FileText icon (red)
   Default: Excel

3. Date range:
   Label: "Date Range"
   Two date inputs side by side: "From" + "To"
   Default: last 30 days
   Quick presets row (small buttons): "7 days" | "30 days" | "90 days" | "This Year"

4. Data scope (Checkboxes):
   Label: "Include in Report"
   - ☑ Revenue Summary
   - ☑ Order Details
   - ☑ Product Performance
   - ☑ Customer Analytics
   - ☐ Inventory Status
   At least one must be checked (validation).

5. Preview summary:
   Light gray Card showing:
   "Format: Excel | Period: Jan 1 – Jan 31, 2026 | Sections: 4 selected"
   Estimated file size: "~2.4 MB" (mock)

6. Footer:
   "Cancel" Button (ghost) + "Generate & Download" Button (gold, Download icon)

Behavior:
- "Generate & Download" shows a progress state:
  1. Button text changes to "Generating..." with spinner (2s simulated delay)
  2. Creates a mock Blob with CSV-like content
  3. Uses URL.createObjectURL + hidden anchor click to trigger download
  4. Filename pattern: "linea-report-{format}-{date}.{ext}"
- On success: Toast "Report exported successfully" (green)
- Dialog closes after download starts
- Disable "Generate & Download" if no scope checkboxes selected

Data shape:
interface ExportConfig {
  format: 'xlsx' | 'csv' | 'pdf';
  dateFrom: string;
  dateTo: string;
  sections: {
    revenue: boolean;
    orders: boolean;
    products: boolean;
    customers: boolean;
    inventory: boolean;
  };
}

interface ReportExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentTab?: string; // pre-select relevant scope
}

Export the component as `ReportExportDialog`.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the component file** — `src/components/admin/ReportExportDialog.tsx`

2. **Wire to existing button** — `src/pages/admin/AdminReports.tsx`
   - The "Export Report" button already exists (lines 234–236) with a `Download` icon
   - Add state: `const [exportOpen, setExportOpen] = useState(false)`
   - Set button `onClick={() => setExportOpen(true)}`
   - Render `<ReportExportDialog isOpen={exportOpen} onClose={() => setExportOpen(false)} />`

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/admin/AdminReports.tsx` | Target: wire existing export button (lines 234–236) to ReportExportDialog |

---

### Module 12 — Product Approval Workflow (`/admin/products`)

**What it does:** Adds a "Pending Approval" tab to the admin products page. Products with status `PENDING_APPROVAL` appear in this queue. Admins can review product details and approve or reject them.

**Key components:**
- `Tabs` — new "Pending Approval" tab with Badge count
- `Dialog` — full product preview for review
- `Button` — Approve (green) / Reject (red)
- `Textarea` — rejection reason
- `Badge` — pending count indicator

**UI flow:**
1. New tab "Pending Approval" with count badge (e.g., "Pending (5)")
2. Tab shows products with `PENDING_APPROVAL` status
3. Each row has a "Review" button opening a detailed preview Dialog
4. Dialog shows full product info: images, name, description, price, category, brand
5. Approve button → status changes to `ACTIVE`, toast "Product approved"
6. Reject button → opens Textarea for rejection reason → status changes to `DRAFT`, toast "Product rejected"

**Loveable prompt:**

```
Build a Product Approval Workflow component for a women's jewelry e-commerce admin app.
This adds an approval queue tab to the existing admin products page.
Renders inside existing AdminLayout. Build only the content area.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Admin theme — white content area. Gold accent (#C9A96E).

Layout: Renders inside existing AdminLayout. Build only the content area.

Component structure:

1. "Pending Approval" Tab:
   - TabsTrigger text: "Pending Approval" + Badge count (gold bg, white text)
   - Example: "Pending Approval (5)"

2. Pending Products Table:
   Columns:
   - Image — 48x48 thumbnail
   - Product Name (bold) + SKU (muted below)
   - Category (Badge, outline)
   - Submitted Price — ₫ formatted
   - Submitted By — staff name + Avatar (24px)
   - Submitted Date — relative time ("2 hours ago")
   - Actions: "Review" Button (outline, gold)

   Empty state: CheckCircle icon (green, large) + "All products have been reviewed"

3. Review Dialog (max-width 720px, scrollable):
   Header: "Review Product" + product name (serif h3)

   Two-column layout inside dialog:
   Left (50%): Image gallery
   - Main image (large, rounded-xl)
   - Thumbnail row (4 small images, click to swap main)

   Right (50%): Product details
   - Name (bold h3)
   - Brand + Category (Badges)
   - Price: ₫ formatted (large, gold) + sale price if present (strikethrough original)
   - SKU, Material, Weight (key-value grid)
   - Stock Quantity
   - Status Badge: "Pending Approval" (amber)

   Below columns (full width):
   - Description (Separator above, full text, muted)
   - Variants table (if any): Size | Material | Price | Stock

   Submitted by info:
   - Avatar (32px) + staff name + date + "Awaiting review" badge

   Footer actions:
   - "Reject" Button (destructive outline, left side)
     → Clicking transforms footer into:
       Textarea "Reason for rejection" (required, min 10 chars)
       + "Cancel" + "Confirm Rejection" Button (destructive)
   - "Approve" Button (green bg, white text, right side, CheckCircle icon)
     → Click shows AlertDialog "Approve this product? It will be visible to customers."
     → Confirm: Toast "Product approved and published" (green)

Behavior:
- Approve changes status to ACTIVE in mock data, removes from pending list
- Reject changes status to DRAFT, removes from pending list
- Badge count updates after each action
- Both actions show 1s loading spinner on button
- Reject requires reason text (min 10 chars)

Data shape:
interface PendingProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  brand: string;
  price: number;
  discountPrice?: number;
  material?: string;
  weight?: number;
  stockQuantity: number;
  description: string;
  images: string[];
  variants?: { size: string; material: string; price: number; stock: number }[];
  status: 'PENDING_APPROVAL';
  submittedBy: { name: string; avatarUrl?: string };
  submittedAt: string;
}

Provide 5 mock pending products.

Export the component as `ProductApprovalWorkflow`.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the component file** — `src/components/admin/ProductApprovalWorkflow.tsx`

2. **Integrate into AdminProducts** — `src/pages/admin/AdminProducts.tsx`
   - Add "Pending Approval" tab alongside existing status filter tabs
   - The Prisma schema already has `PENDING_APPROVAL` in the `ProductStatus` enum (line 67)

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/admin/AdminProducts.tsx` | Target: add "Pending Approval" tab to product management |
| `backend/prisma/schema.prisma` | `ProductStatus` enum includes `PENDING_APPROVAL` (line 67) |

---

### Module 13 — Customer Marketing Tools (`/admin/marketing`)

**What it does:** New admin page for creating and managing marketing campaigns. Includes campaign list, multi-step campaign creation wizard, and customer segment management.

**Key components:**
- `Tabs` — Campaigns, Create Campaign, Segments
- Multi-step form (4 steps) — campaign creation wizard
- `DataTable` — campaign list
- `Card` — segment cards
- `Badge` — campaign status

**UI flow:**
1. Three tabs: Active Campaigns | Create Campaign | Segments
2. Campaigns tab: table of campaigns with status, target, schedule, performance
3. Create Campaign: 4-step wizard (Details → Segment → Compose → Schedule)
4. Segments tab: cards showing customer segments with counts

**Loveable prompt:**

```
Build a Customer Marketing Tools page for a women's jewelry e-commerce admin app.
This is a new page at /admin/marketing.
Renders inside existing AdminLayout. Build only the content area.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Admin theme — white content area. Gold accent (#C9A96E).

Layout: Renders inside existing AdminLayout. Build only the content area.

Page heading: "Marketing" (bold h2) + Megaphone icon

Page Tabs: Campaigns | Create Campaign | Segments

=== TAB 1: Campaigns ===

Toolbar: Search Input ("Search campaigns...") + Filter by Status Select (All / Draft / Active / Completed / Paused)

Campaigns DataTable:
Columns:
1. Campaign Name (bold) + type badge below (Email / Push / SMS)
2. Status Badge: Draft (gray) | Scheduled (blue) | Active (green) | Completed (purple) | Paused (amber)
3. Target Segment — segment name
4. Sent / Delivered — "1,200 / 1,150" format
5. Open Rate — percentage with color (green if >20%, amber if 10-20%, red if <10%)
6. Click Rate — percentage
7. Scheduled / Sent Date
8. Actions DropdownMenu: View Stats | Duplicate | Pause/Resume | Delete

Pagination: 10 per page.

Empty state: Megaphone icon + "No campaigns yet" + "Create your first campaign"

=== TAB 2: Create Campaign (4-step wizard) ===

Step indicator at top: horizontal stepper with 4 circles connected by lines.
Steps: 1. Details → 2. Audience → 3. Content → 4. Schedule
Completed steps: gold filled circle + check icon. Current: gold ring, pulsing. Future: gray.

Step 1 — Campaign Details:
- Campaign Name (Input, required)
- Campaign Type (RadioGroup): Email | Push Notification | SMS
- Description (Textarea, optional)
- "Next" Button (gold, right-aligned)

Step 2 — Select Audience:
- Segment selection (RadioGroup of Cards):
  Each segment Card: segment name (bold) + description + customer count Badge
  Options: All Customers | New Customers (last 30 days) | Repeat Customers (2+ orders) | VIP (spent > ₫5M) | Inactive (no order in 90 days)
- Or: "Custom Filter" option that shows:
  - Min Orders (number Input)
  - Min Total Spent (₫ Input)
  - Registered After (DatePicker)
  - "Preview Count" button → shows "~245 customers match"
- "Back" + "Next" buttons

Step 3 — Compose Content:
If Email type:
  - Subject Line (Input, required)
  - Preview Text (Input, optional, muted hint "Shows in email client preview")
  - Email Body (large Textarea, 10 rows — placeholder for future rich editor)
  - Variable insertion dropdown: Select with options {{customerName}}, {{orderCount}}, {{lastOrderDate}}
    - Selecting inserts at cursor position

If Push Notification:
  - Title (Input, max 50 chars with counter)
  - Body (Textarea, max 200 chars with counter)
  - Image URL (Input, optional)

If SMS:
  - Message (Textarea, max 160 chars with counter, shows segment count)

Preview panel (right side, 40% width):
  Mock device frame showing how the message looks
  For email: simplified email layout
  For push: phone notification card
  For SMS: chat bubble

- "Back" + "Next" buttons

Step 4 — Schedule & Review:
- Send option (RadioGroup): "Send Now" | "Schedule for Later"
- If schedule: DatePicker + time Select
- Review summary Card:
  - Campaign name, type, target segment, estimated reach
  - Content preview (truncated)
- "Back" + "Send Campaign" / "Schedule Campaign" Button (gold)
  → AlertDialog confirmation: "This will send to X customers. Continue?"
  → Toast "Campaign scheduled successfully" or "Campaign sent successfully"

=== TAB 3: Segments ===

Segment cards grid (3 columns, responsive):
Each Card:
- Segment name (bold h4)
- Description (muted)
- Customer count Badge (gold outline)
- "Used in X campaigns" muted text
- Footer: "View Customers" Button (ghost) + "Edit" Button (outline)

"Create Segment" Button (gold, top-right) opens Dialog:
- Segment Name (Input)
- Description (Textarea)
- Filter rules:
  - "Minimum orders" number Input
  - "Minimum total spent" ₫ Input
  - "Registered after" DatePicker
  - "Last order within" Select (30 days / 60 days / 90 days / Any)
- Footer: Cancel + Save

Data shapes:

interface Campaign {
  id: string;
  name: string;
  type: 'email' | 'push' | 'sms';
  status: 'draft' | 'scheduled' | 'active' | 'completed' | 'paused';
  segmentId: string;
  segmentName: string;
  content: {
    subject?: string;
    body: string;
    previewText?: string;
  };
  stats: {
    sent: number;
    delivered: number;
    opened: number;
    clicked: number;
  };
  scheduledAt?: string;
  sentAt?: string;
  createdAt: string;
}

interface CustomerSegment {
  id: string;
  name: string;
  description: string;
  customerCount: number;
  campaignCount: number;
  filters: {
    minOrders?: number;
    minSpent?: number;
    registeredAfter?: string;
    lastOrderWithin?: number; // days
  };
}

Provide 6 mock campaigns and 5 mock segments.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the page file** — `src/pages/admin/AdminMarketing.tsx`

2. **Register the route** — add in `src/App.tsx` inside the `/admin` route group

3. **Add sidebar link** — update admin sidebar navigation to include "Marketing" under the COMMERCE section (with Megaphone icon)

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/App.tsx` | Add `/admin/marketing` route |
| `src/pages/admin/AdminContent.tsx` | Pattern reference: tabbed admin interface with multiple content areas |
| `src/components/admin/AdminSidebar.tsx` | Add "Marketing" nav item |

---

### Module 14 — Payment Gateway Configuration (`/admin/settings` payment tab)

**What it does:** Enhances the existing Payment tab in AdminSystemSettings with gateway cards, API key configuration, test connection functionality, and toggle switches per provider.

**Key components:**
- `Card` — one per payment gateway
- `Switch` — enable/disable gateway
- `Input` (password type) — masked API keys
- `Button` — "Test Connection" per gateway
- `Badge` — connection status

**UI flow:**
1. Navigate to Admin Settings → Payment tab (already exists at lines 359–407)
2. Three gateway cards: Stripe, VNPay, COD
3. Each card has enable/disable Switch, configuration fields, and test connection
4. Test button simulates API ping and shows status Badge

**Loveable prompt:**

```
Build a Payment Gateway Configuration component for a women's jewelry e-commerce
admin app. This enhances the existing Payment tab in the System Settings page.
Renders inside existing AdminLayout. Build only the content area.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Admin theme — white content area. Gold accent (#C9A96E).

Layout: Renders inside existing AdminLayout. Build only the content area.
This replaces the current Payment tab content in System Settings.

Component structure:

Page header: "Payment Configuration" (bold h3) + CreditCard icon
Muted subtitle: "Configure payment gateways for your store"

Gateway Cards (stacked vertically, gap-6):

1. Stripe Card:
   - Card header: Stripe logo placeholder (bold "Stripe" text in purple #635BFF) + Switch toggle (right)
   - Connection Badge: "Connected" (green) / "Not configured" (gray) / "Error" (red)
   - When enabled, show config section:
     - Publishable Key: Input (text, monospace, placeholder "pk_live_...")
     - Secret Key: Input (password type, monospace, placeholder "sk_live_...")
       Eye toggle button to show/hide
     - Webhook Secret: Input (password, placeholder "whsec_...")
     - Mode RadioGroup: "Live" (green dot) | "Test" (amber dot)
     - "Test Connection" Button (outline, Zap icon)
       → Click: spinner 2s → Badge "Connected ✓" (green) or "Connection failed" (red)
     - "Save" Button (gold, right-aligned)

2. VNPay Card:
   - Card header: "VNPay" (bold, blue #0050AA) + Switch toggle
   - Connection Badge (same as above)
   - When enabled:
     - Terminal ID (Input, text)
     - Merchant ID (Input, text)
     - Secret Key (Input, password, eye toggle)
     - API URL (Input, text, default value pre-filled)
     - "Test Connection" + "Save" buttons

3. Cash on Delivery (COD) Card:
   - Card header: "Cash on Delivery" (bold) + Banknote icon + Switch toggle
   - When enabled:
     - Additional COD Fee: Input (₫, number, default 0)
     - Maximum COD Amount: Input (₫, number, placeholder "No limit")
     - Available Regions: multi-select or Checkbox list:
       ☑ Ho Chi Minh City | ☑ Hanoi | ☑ Da Nang | ☐ Other provinces
     - "Save" Button (gold)

General settings section (below gateway cards):
Separator + "General Payment Settings" heading
- Default Currency: Select (VND / USD)
- Tax Rate (%): Input (number, e.g., 10)
- Invoice Prefix: Input (text, e.g., "INV-")
- "Save General Settings" Button (gold)

Behavior:
- Disabling a gateway Switch shows AlertDialog: "Disabling [gateway] will prevent customers from using this payment method. Continue?"
- "Test Connection" runs simulated check (2s) and updates Badge status
- Unsaved changes indicator: small amber dot on the tab label
- "Save" shows spinner 1s → Toast "Payment settings saved" (green)
- Masked API keys show as "••••••••••••" with eye toggle to reveal

Data shape:
interface PaymentGatewayConfig {
  id: string;
  name: string;
  provider: 'stripe' | 'vnpay' | 'cod';
  isEnabled: boolean;
  isConnected: boolean;
  config: Record<string, string>;
  mode?: 'live' | 'test';
}

interface PaymentSettings {
  defaultCurrency: 'VND' | 'USD';
  taxRate: number;
  invoicePrefix: string;
}

Export the component as `PaymentGatewayConfig`.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the component file** — `src/components/admin/PaymentGatewayConfig.tsx`

2. **Replace existing Payment tab content** — in `src/pages/admin/AdminSystemSettings.tsx`
   - Lines 359–407 currently have a simpler payment configuration
   - Replace that block with `<PaymentGatewayConfig />`

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/admin/AdminSystemSettings.tsx` | Target: replace Payment tab content (lines 359–407) |

---

### Module 15 — Shipping Configuration (`/admin/settings` shipping tab)

**What it does:** Enhances the existing Shipping tab in AdminSystemSettings with shipping zones, carrier management, and free shipping rules.

**Key components:**
- `Table` + `Dialog` — shipping zones CRUD
- `Card` — carrier configuration
- `Switch` — enable/disable carriers
- `Input` — rate tables, thresholds

**UI flow:**
1. Navigate to Admin Settings → Shipping tab (already exists at lines 410–471)
2. Three sections: Shipping Zones, Carriers, Free Shipping Rules
3. Zones can be added/edited/deleted via a Dialog
4. Carriers can be toggled on/off with rate configuration

**Loveable prompt:**

```
Build a Shipping Configuration component for a women's jewelry e-commerce admin app.
This enhances the existing Shipping tab in the System Settings page.
Renders inside existing AdminLayout. Build only the content area.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Admin theme — white content area. Gold accent (#C9A96E).

Layout: Renders inside existing AdminLayout. Build only the content area.
This replaces the current Shipping tab content in System Settings.

Component structure:

Page header: "Shipping Configuration" (bold h3) + Truck icon
Muted subtitle: "Manage shipping zones, carriers, and delivery rules"

=== Section 1: Shipping Zones ===
Section heading: "Shipping Zones" + "Add Zone" Button (gold, small, Plus icon)

Zones Table:
Columns:
1. Zone Name (bold)
2. Regions covered (truncated list, e.g., "HCMC, Hanoi, Da Nang + 2 more")
3. Base Rate — ₫ formatted
4. Estimated Days — "2–4 days"
5. Status — Switch (Active/Inactive)
6. Actions — Edit | Delete (DropdownMenu)

Add/Edit Zone Dialog (max-width 520px):
- Zone Name (Input, required) — e.g., "Southern Vietnam"
- Regions (multi-select checkboxes in a scrollable area):
  ☑ Ho Chi Minh City | ☐ Hanoi | ☐ Da Nang | ☐ Can Tho | ☐ Hai Phong
  ☐ Binh Duong | ☐ Dong Nai | ☐ Other Northern | ☐ Other Central | ☐ Other Southern
- Base Rate (₫ Input, number)
- Per kg Rate (₫ Input, number) — additional per kilogram
- Estimated Delivery (two number inputs): min days – max days
- Free Shipping Threshold (₫ Input, 0 = no free shipping for this zone)
- Status Switch (Active/Inactive)
- Footer: Cancel + Save

Delete: AlertDialog "Delete zone '[name]'? Orders to these regions will use the default rate."

=== Section 2: Carriers ===
Section heading: "Shipping Carriers"

Carrier Cards (3 cards in a row, responsive stack):

a. "Standard Delivery" Card:
   - Truck icon (muted) + "Standard" title + Switch toggle (right)
   - When enabled: show tracking URL pattern Input (e.g., "https://tracking.example.com/{trackingNumber}")
   - Rate type RadioGroup: "Use zone rates" | "Flat rate" (shows ₫ Input if flat)

b. "Express Delivery" Card:
   - Zap icon + "Express" title + Switch toggle
   - When enabled: flat rate Input (₫) + estimated days Input
   - Surcharge multiplier: Input (e.g., 1.5× standard rate)

c. "Same Day (HCMC)" Card:
   - Clock icon + "Same Day" title + Switch toggle
   - When enabled: flat rate Input (₫) + cutoff time Select (9:00 AM / 12:00 PM / 3:00 PM)
   - Available regions: fixed "Ho Chi Minh City only" label

Each card: "Save" Button at bottom.

=== Section 3: Free Shipping Rules ===
Section heading: "Free Shipping Rules" + Separator

Rules list (editable):
- Global free shipping threshold: ₫ Input + "Apply globally" Switch
- Per-zone overrides: table showing zone name + threshold (editable inline)
- Promo free shipping: Switch "Allow voucher codes to grant free shipping"

"Save All Settings" Button (gold, full width, bottom).

Behavior:
- Adding/editing zones updates the table in real-time (mock state)
- Carrier toggles show AlertDialog if disabling: "This will remove [carrier] as a delivery option"
- Save buttons show spinner 1s → Toast "Shipping settings saved"

Data shape:
interface ShippingZone {
  id: string;
  name: string;
  regions: string[];
  baseRate: number;
  perKgRate: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  freeShippingThreshold: number;
  isActive: boolean;
}

interface ShippingCarrier {
  id: string;
  name: string;
  type: 'standard' | 'express' | 'same_day';
  isEnabled: boolean;
  flatRate?: number;
  trackingUrlPattern?: string;
  cutoffTime?: string;
}

interface FreeShippingRules {
  globalThreshold: number;
  isGlobalEnabled: boolean;
  allowVoucherFreeShipping: boolean;
  zoneOverrides: { zoneId: string; threshold: number }[];
}

Export the component as `ShippingConfig`.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the component file** — `src/components/admin/ShippingConfig.tsx`

2. **Replace existing Shipping tab content** — in `src/pages/admin/AdminSystemSettings.tsx`
   - Lines 410–471 currently have a simpler shipping configuration
   - Replace that block with `<ShippingConfig />`

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/admin/AdminSystemSettings.tsx` | Target: replace Shipping tab content (lines 410–471) |

---

### Module 16 — Email Template Management (`/admin/settings` email tab)

**What it does:** Enhances the existing Email tab in AdminSystemSettings with template cards, an edit Sheet with subject/body editing, variable insertion, and a live preview panel.

**Key components:**
- `Card` — template cards per email type
- `Sheet` — edit panel (slides from right)
- `Input` — subject line
- `Textarea` — email body with variable tokens
- `Select` — variable insertion dropdown
- Preview panel — rendered email preview

**UI flow:**
1. Navigate to Admin Settings → Email tab (already exists at lines 474–513)
2. Template cards for each email trigger event
3. Clicking "Edit" opens a Sheet with subject, body, and live preview
4. Variable dropdown inserts tokens like `{{customerName}}`
5. Preview updates in real-time as content is edited

**Loveable prompt:**

```
Build an Email Template Management component for a women's jewelry e-commerce admin app.
This enhances the existing Email tab in the System Settings page.
Renders inside existing AdminLayout. Build only the content area.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Admin theme — white content area. Gold accent (#C9A96E).

Layout: Renders inside existing AdminLayout. Build only the content area.
This replaces the current Email tab content in System Settings.

Component structure:

Page header: "Email Templates" (bold h3) + Mail icon
Muted subtitle: "Customize transactional email templates sent to customers"

Template Cards grid (2 columns desktop, 1 mobile):

Each Template Card:
- Left icon (48px circle, colored bg per type):
  - Order Confirmation: green bg, CheckCircle icon
  - Shipping Notification: blue bg, Truck icon
  - Delivery Confirmed: purple bg, Package icon
  - Password Reset: amber bg, Lock icon
  - Welcome Email: gold bg, UserPlus icon
  - Order Cancelled: red bg, XCircle icon
- Content:
  - Template name (bold) — e.g., "Order Confirmation"
  - Trigger description (muted) — e.g., "Sent when an order is successfully placed"
  - Last edited: "2 days ago" or "Never edited" (muted, small)
- Right side:
  - Status Badge: "Active" (green) / "Draft" (gray)
  - Switch toggle (Active/Inactive)
  - "Edit" Button (outline, Pencil icon)

Edit Template Sheet (side panel, 640px width, slides from right):
- Sheet header: template name + "Edit Template" subtitle

Two-column layout inside Sheet:
Left column (55%): Editor
- Subject Line Input (full width)
  - Below: "Characters: 42/100" counter
- Variable insertion:
  - Select dropdown: "Insert Variable"
  - Options: {{customerName}}, {{orderNumber}}, {{orderTotal}}, {{trackingNumber}},
    {{deliveryDate}}, {{storeName}}, {{supportEmail}}
  - Selecting inserts the variable at textarea cursor position
- Email Body Textarea (12 rows, monospace font)
  - Placeholder with sample template text
- "Formatting help" collapsible:
  - Small text showing variable syntax: "Use {{variableName}} to insert dynamic content"

Right column (45%): Live Preview
- Label: "Preview" + device toggle (Desktop / Mobile icons)
- Mock email frame:
  - Email header bar: "From: Linea Jewelry <hello@linea.vn>" (muted)
  - Subject line rendered (bold)
  - Body rendered with variables replaced by sample values:
    {{customerName}} → "Nguyễn Thị Mai"
    {{orderNumber}} → "#ORD-2026-001"
    {{orderTotal}} → "₫1,250,000"
    {{trackingNumber}} → "VN123456789"
    {{deliveryDate}} → "March 15, 2026"
    {{storeName}} → "Linea Jewelry"
    {{supportEmail}} → "care@linea.vn"
  - Preview updates in real-time as subject/body changes
  - Gold header bar in email with "LINEA JEWELRY" brand

Sheet footer: "Discard Changes" Button (ghost) + "Save Template" Button (gold)

Behavior:
- Live preview renders body text with variables replaced by sample values
- Variable Select inserts at current textarea cursor position
- Switching device toggle changes preview width (600px desktop / 320px mobile)
- Save shows spinner 1s → Toast "Template saved successfully" (green)
- "Discard Changes" → AlertDialog "You have unsaved changes. Discard?"
- Toggling template Switch off → AlertDialog "Disabling will stop sending [template name] emails"

Data shape:
interface EmailTemplate {
  id: string;
  name: string;
  slug: string;
  triggerEvent: 'order_confirmation' | 'shipping_notification' | 'delivery_confirmed' |
    'password_reset' | 'welcome' | 'order_cancelled';
  subject: string;
  body: string;
  isActive: boolean;
  lastEditedAt?: string;
}

interface EmailTemplateVariable {
  key: string;
  label: string;
  sampleValue: string;
}

Provide 6 mock templates with realistic default content.

Export the component as `EmailTemplateManager`.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the component file** — `src/components/admin/EmailTemplateManager.tsx`

2. **Replace existing Email tab content** — in `src/pages/admin/AdminSystemSettings.tsx`
   - Lines 474–513 currently have a simpler email template list
   - Replace that block with `<EmailTemplateManager />`

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/admin/AdminSystemSettings.tsx` | Target: replace Email tab content (lines 474–513) |

---

### Module 17 — Audit / Activity Logs Viewer (`/admin/audit-logs`)

**What it does:** New admin page showing a searchable, filterable table of all admin actions. Each row shows who did what, when, on which entity, and from what IP. Rows are expandable to show JSON detail payload.

**Key components:**
- `DataTable` — audit log entries with expandable rows
- `Input` — search by user or action
- `Select` — filter by action type, entity type
- Date range picker
- `Badge` — color-coded action type
- `Avatar` — user who performed action
- Expandable JSON details (collapsible row content)

**UI flow:**
1. Full-width table of audit log entries, most recent first
2. Filters: search, action type, entity type, date range
3. Each row: timestamp, user avatar+name, action badge, entity, entity ID
4. Clicking a row expands to show JSON details payload
5. Pagination

**Loveable prompt:**

```
Build an Audit Logs Viewer page for a women's jewelry e-commerce admin app.
This is a new page at /admin/audit-logs.
Renders inside existing AdminLayout. Build only the content area.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS, lucide react icon.
Design: Admin theme — white content area. Gold accent (#C9A96E).

Layout: Renders inside existing AdminLayout. Build only the content area.

Page heading: "Audit Logs" (bold h2) + Shield icon
Muted subtitle: "Track all administrative actions for accountability and debugging"

Toolbar (flex row, responsive wrap):
- Search Input (placeholder "Search by user or action...", Search icon)
- Action Type Select: All | CREATE | UPDATE | DELETE | LOGIN | EXPORT
- Entity Type Select: All | Product | Order | Customer | Voucher | Settings | Staff
- Date Range: two date inputs (From / To)
- "Refresh" Button (ghost, RefreshCw icon)
- "Export Logs" Button (ghost, Download icon)

Stats row (4 mini KPI Cards):
- "Total Actions" — count (e.g., 1,247)
- "Today" — count (e.g., 34)
- "Unique Users" — count (e.g., 8)
- "Alerts" — count (e.g., 2, red if > 0)

Audit Log Table:
Columns:
1. Timestamp — formatted: "Mar 8, 2026 14:32:05" (monospace, small)
   + relative time below ("2 hours ago", muted)
2. User — Avatar (28px) + full name (bold) + role Badge (Admin gold / Staff blue) below
3. Action — Badge color-coded:
   - CREATE: green bg
   - UPDATE: blue bg
   - DELETE: red bg
   - LOGIN: purple bg
   - EXPORT: amber bg
   - Text is the action verb (e.g., "CREATE")
4. Entity — entity type text + entity ID (monospace, muted, small, truncated)
   e.g., "Product" + "clz8abc123..."
5. Description — human-readable summary (1-line truncate)
   e.g., "Created product 'Gold Pearl Necklace'"
6. IP Address — monospace, muted (e.g., "192.168.1.105")
7. Expand toggle — ChevronDown icon button

Expandable row details (when expanded):
- Light gray background (#F9FAFB) panel below the row
- "Details" heading + formatted JSON view:
  - Pretty-printed JSON in a pre/code block (monospace, small)
  - Syntax-colored: keys in blue, strings in green, numbers in gold
- Copy JSON button (top-right of JSON block, copies to clipboard)
- Example JSON:
  ```json
  {
    "productId": "clz8abc123",
    "changes": {
      "name": { "from": "Gold Ring", "to": "18K Gold Ring" },
      "price": { "from": 1200000, "to": 1350000 }
    }
  }
  ```

Pagination: 20 per page. Show total count: "Showing 1–20 of 1,247 entries"

Empty state (no results after filter): "No audit logs match your filters"

Behavior:
- Filters apply immediately (client-side on mock data)
- Clicking a row toggles the expanded JSON details
- Only one row can be expanded at a time
- "Refresh" button simulates re-fetch with skeleton loading (1s)
- "Export Logs" downloads a mock CSV file
- Copy JSON button: Toast "JSON copied to clipboard"
- Table rows alternate white/gray-50 backgrounds
- Expanded row has a subtle left gold border (4px)

Data shape (matching Prisma schema):
interface AuditLog {
  id: string;
  userId: string | null;
  userName: string;
  userRole: 'admin' | 'staff';
  userAvatarUrl?: string;
  action: string;  // e.g., "CREATE_PRODUCT", "CONFIRM_ORDER", "LOGIN"
  entity: string;  // e.g., "Product", "Order", "Customer"
  entityId: string | null;
  details: string | null;  // JSON string with additional context
  ipAddress: string | null;
  createdAt: string;  // ISO date
}

Note: This matches the Prisma AuditLog model:
  id        String   @id @default(cuid())
  userId    String?
  action    String
  entity    String
  entityId  String?
  details   String?  // JSON string
  ipAddress String?
  createdAt DateTime @default(now())

Provide 20 mock audit log entries covering varied actions, entities, and users.

Do NOT: add routing logic, authentication guards, or API calls — use mock data only.
```

#### Implementation Steps & Commentary

1. **Create the page file** — `src/pages/admin/AdminAuditLogs.tsx`

2. **Register the route** — add in `src/App.tsx` inside the `/admin` route group

3. **Add sidebar link** — update admin sidebar navigation to include "Audit Logs" under the SETTINGS section (with Shield icon)

4. **Data shape matches Prisma** — the `AuditLog` model is defined in `backend/prisma/schema.prisma` (lines 541–556) with fields: `id`, `userId`, `action`, `entity`, `entityId`, `details` (JSON string), `ipAddress`, `createdAt`

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/App.tsx` | Add `/admin/audit-logs` route |
| `backend/prisma/schema.prisma` | AuditLog model (lines 541–556) — data shape reference |
| `src/components/admin/AdminSidebar.tsx` | Add "Audit Logs" nav item |
| `src/pages/admin/AdminContent.tsx` | Pattern reference: admin page structure |

---

## Recommended Implementation Sequence (for Loveable)

| Order | Module(s) | Rationale |
|-------|-----------|-----------|
| 1 | **2 + 3** — Search Autocomplete + History | Shared component, high customer impact |
| 2 | **1** — Social Login | Small, high conversion impact |
| 3 | **6** — Reorder | Small, high retention impact |
| 4 | **10 + 11** — Print + Export | Admin daily operations |
| 5 | **12** — Approval Workflow | Product governance |
| 6 | **14 + 15 + 16** — Payment/Shipping/Email Config | Settings tabs (related, batch together) |
| 7 | **17** — Audit Logs | Compliance and debugging |
| 8 | **5** — Report Reviews | Content moderation |
| 9 | **7 + 8** — FAQ + Shopping Guide | Information pages (related) |
| 10 | **4** — Product Comparison | Standalone feature |
| 11 | **9** — Blog/News | Largest (2 pages) |
| 12 | **13** — Marketing Tools | Most complex, lowest priority |

---

## Usage Notes

- All prompts are self-contained and copy-pasteable into [Loveable](https://lovable.dev)
- Build **Modules 2+3** first as they enhance the existing header search
- Admin modules (10–17) assume the existing AdminLayout shell is already built
- For Modules 14–16, the components replace existing content in `AdminSystemSettings.tsx` tabs
- Each prompt specifies mock data only — wire up real API calls after the UI shell is approved
- Data shapes for Module 17 (Audit Logs) match the Prisma `AuditLog` model exactly
