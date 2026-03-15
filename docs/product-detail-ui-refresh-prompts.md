# Product Detail Page — UI Refresh Prompts

**Project:** Linea Accessorize Jewelry — Women's Jewelry E-Commerce
**Last Updated:** 2026-03-14
**Purpose:** 3 self-contained Loveable prompts to refine the product detail page toward a clean, luxury jewelry aesthetic matching the reference design.

---

## Summary Table

| # | Module | Target File | Scope |
|---|---|---|---|
| 1 | ProductImageGallery Refinement | `src/components/product/ProductImageGallery.tsx` | Thumbnail spacing, main image aspect, hover zoom |
| 2 | ProductInfo Restructure | `src/components/product/ProductInfo.tsx` | Section reorder, new Try-It-On button, installment row, remove inline details |
| 3 | Page Layout & Spacing | `src/pages/ProductDetail.tsx` | Grid ratio, padding, max-width, skeleton update |

---

## Execution Order

1. **Prompt 1** (Gallery) — self-contained, no dependencies
2. **Prompt 2** (ProductInfo) — self-contained, largest change
3. **Prompt 3** (Page layout) — run after 1 & 2 to tune spacing with final content

**After each prompt:** run `npm run dev`, navigate to `/product/:productId`, visually compare against reference. Check mobile at 375px and 768px. Verify no TS errors with `npm run build`.

---

## Prompt 1 — ProductImageGallery Refinement

**What it does:** Refines the existing product image gallery for a more luxurious feel — thinner thumbnail borders, more breathing room between thumbnails, taller portrait-style main image, and a subtle hover zoom.

**Target:** `src/components/product/ProductImageGallery.tsx`

**Loveable prompt:**

```
Refine the existing ProductImageGallery component in
src/components/product/ProductImageGallery.tsx for a luxury jewelry product page.

Tech: React 18, TypeScript, ShadcnUI, TailwindCSS, lucide-react (direct imports only,
e.g. import X from "lucide-react/dist/esm/icons/x"). Import alias: @/ → src/.
Design: Clean, minimal, feminine luxury. #FAFAFA bg, #C9A96E gold, #1A1A1A text.

This component ALREADY EXISTS — edit it in place, do NOT recreate it from scratch.
Preserve ALL existing logic: mobile swipe (touch handlers), ImageZoom modal,
currentImageIndex state, sorted images array, placeholder fallback.

Changes to make:

1. Desktop thumbnail strip (the vertical column of thumbnail buttons):
   - Change selected-state border from `border-2 border-foreground` to
     `border border-foreground` (thinner, 1px, more refined)
   - Change unselected hover from `border-2 border-transparent hover:border-muted-foreground/50`
     to `border border-transparent hover:border-muted-foreground/40`
   - Increase vertical gap between thumbnails from `gap-2` to `gap-3`

2. Desktop main image container:
   - Change aspect ratio from `aspect-square` to `aspect-[4/5]` (taller, portrait-style
     for jewelry photography)
   - Change hover zoom from `group-hover:scale-105` to `group-hover:scale-[1.03]`
     (subtler, more refined)

3. Mobile image container:
   - Change aspect ratio from `aspect-square` to `aspect-[4/5]` (match desktop)

Do NOT change: ImageZoom component usage, touch event handlers, dot indicators on mobile,
thumbnail click handlers, image sorting logic, any imports, component props, or TypeScript types.
```

#### Implementation Steps & Commentary

1. **Edit thumbnail border classes** — lines 72–77 in current file. Change `border-2` to `border` for both selected and unselected states.
2. **Edit thumbnail container gap** — line 67. Change `gap-2` to `gap-3`.
3. **Edit desktop main image aspect** — line 91. Change `aspect-square` to `aspect-[4/5]`.
4. **Edit desktop hover zoom** — line 97. Change `scale-105` to `scale-[1.03]`.
5. **Edit mobile image aspect** — line 106. Change `aspect-square` to `aspect-[4/5]`.

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/components/product/ProductImageGallery.tsx` | Target — edit in place |
| `src/components/product/ImageZoom.tsx` | Context — do not modify |

---

## Prompt 2 — ProductInfo Restructure

**What it does:** Restructures the product info panel to match the reference luxury jewelry layout: serif title, new "Thu Truc Tiep" (Try It On) button, installment financing info row, and removes the inline product details block (already shown in ProductDescription).

**Target:** `src/components/product/ProductInfo.tsx`

**Loveable prompt:**

```
Restructure the existing ProductInfo component in
src/components/product/ProductInfo.tsx for a luxury jewelry product page.

Tech: React 18, TypeScript, ShadcnUI components, TailwindCSS,
lucide-react (direct imports ONLY, e.g. import Sparkles from "lucide-react/dist/esm/icons/sparkles").
Import alias: @/ → src/. All UI text must be in Vietnamese.
Design: Clean, minimal, feminine luxury. #FAFAFA bg, #C9A96E gold, #1A1A1A text.
Typography: serif for product title (font-serif font-normal), sans-serif body (font-light).

This component ALREADY EXISTS — edit it in place, do NOT recreate from scratch.
Preserve ALL existing logic: useCartStore integration, formatPrice helper,
METAL_OPTIONS array, getSizesForCategory / getDefaultTab / isBraceletCategory helpers,
handleAddToBag, quantity increment/decrement, SizeChartDialog, all state variables,
all TypeScript types and interfaces.

New section order (top to bottom):

1. Breadcrumb — KEEP exactly as-is (desktop-only, hidden lg:block)

2. Concierge banner — make it more prominent:
   - Wrap in a div with `border border-border/60 px-4 py-3`
   - Keep the same Link and text content

3. Product title — REMOVE the category label paragraph above the title (the one showing
   product.category?.name). Change the h1 from `text-2xl md:text-3xl font-light` to
   `text-2xl md:text-3xl font-serif font-normal` for a luxury serif feel.

4. Price — KEEP the existing price block (displayPrice, discount strikethrough).
   Add `mt-2` spacing above it.

5. NEW — "Thu Truc Tiep" (Try It On) button:
   - Full-width Button, black background (bg-foreground text-background),
     h-12, rounded-none, font-light
   - Icon: import Sparkles from "lucide-react/dist/esm/icons/sparkles",
     place before text, className="h-4 w-4 mr-2"
   - Text: "Thu Truc Tiep" (Try It On in Vietnamese)
   - onClick: show toast "Tinh nang thu truc tiep se som ra mat!" (Coming soon message)
   - This is a mock-only button, no real AR/try-on logic

6. NEW — Installment info row:
   - A paragraph with className="text-sm font-light text-muted-foreground"
   - Text: "Tra gop 0% — chi tu {formatPrice(Math.round(displayPrice / 12))}/thang"
   - This calculates price/12 and displays it — purely informational, no click handler

7. Metal selector — KEEP exactly as-is (METAL_OPTIONS with color dots)

8. Size selector — KEEP exactly as-is (category-aware sizes)

9. Sizing kit confirmation — KEEP exactly as-is (bracelet-only)

10. Quantity + Size chart + Add to Cart — KEEP exactly as-is

REMOVE the entire "Product details" block (lines 161–191 in the current file) — the
bordered section containing material, weight, color, and shortDescription. This
information already exists in the ProductDescription component rendered separately.

Do NOT change: any imports except adding Sparkles, component props interface,
formatPrice function, METAL_OPTIONS, size helper functions, cart store integration,
SizeChartDialog usage, or any TypeScript types.
```

#### Implementation Steps & Commentary

1. **Add Sparkles import** — add `import Sparkles from "lucide-react/dist/esm/icons/sparkles"` to imports
2. **Enhance concierge banner** — wrap existing `<p>` in a bordered div
3. **Remove category label** — delete the `<p>` showing `product.category?.name` above the title (line 143)
4. **Change title typography** — swap `font-light` to `font-serif font-normal` on the `<h1>` (line 145)
5. **Add Try It On button** — new Button after the price block, before metal selector
6. **Add installment row** — new `<p>` after the Try It On button
7. **Delete product details block** — remove the entire `<div className="space-y-4 py-4 border-b">` section (lines 161–191)

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/components/product/ProductInfo.tsx` | Target — edit in place |
| `src/components/product/ProductDescription.tsx` | Context — confirms material/weight/color details already shown here |
| `src/stores/cartStore.ts` | Context — cart integration must be preserved |
| `src/components/product/SizeChartDialog.tsx` | Context — dialog must be preserved |

---

## Prompt 3 — Page Layout & Spacing

**What it does:** Adjusts the product detail page grid and spacing to give more room to the image gallery and align with the refined components from Prompts 1 and 2.

**Target:** `src/pages/ProductDetail.tsx`

**Loveable prompt:**

```
Adjust the layout and spacing of the existing ProductDetail page in
src/pages/ProductDetail.tsx for a luxury jewelry product page.

Tech: React 18, TypeScript, ShadcnUI, TailwindCSS, React Router v6.
Import alias: @/ → src/. All UI text must be in Vietnamese.
Design: Clean, minimal, feminine luxury. #FAFAFA bg, #C9A96E gold, #1A1A1A text.

This page ALREADY EXISTS — edit it in place, do NOT recreate from scratch.
Preserve ALL existing logic: React Router useParams, React Query hooks (useProduct,
useRelatedProducts, useProducts), error state, loading state, mobile breadcrumb,
ProductImageGallery, ProductInfo, ProductDescription, ProductCarousel sections,
Header, Footer. Do not change any imports or remove any components.

Changes to make:

1. Product section container (the <section> wrapping the grid):
   - Add `max-w-[1400px] mx-auto` to constrain width on ultrawide screens

2. Product grid:
   - Change `lg:grid-cols-2` to `lg:grid-cols-[1.15fr_0.85fr]` (more space for images,
     slightly narrower info panel)

3. Right column (the div wrapping ProductInfo + ProductDescription):
   - Change `lg:pl-12` to `lg:pl-16` (more breathing room)
   - Change `lg:top-6` to `lg:top-8` (slightly more offset from top when sticky)

4. Update ProductDetailSkeleton to match:
   - Add `max-w-[1400px] mx-auto` to its outer section
   - Change its grid from `lg:grid-cols-2` to `lg:grid-cols-[1.15fr_0.85fr]`
   - Change its right column `lg:pl-12` to `lg:pl-16`
   - Change its image skeleton from `aspect-square` to `aspect-[4/5]` (match gallery)

5. "You might also like" section heading:
   - Change text from "You might also like" to "Ban cung co the thich"

6. "Our other {category}" section heading:
   - Change text from "Our other {product.category.name}" to
     "{product.category.name} khac cua chung toi"

Do NOT change: any React Router logic, React Query hooks, error handling,
conditional rendering, component imports, or the order of sections.
```

#### Implementation Steps & Commentary

1. **Add max-width to product section** — line 77, add `max-w-[1400px] mx-auto` to the `<section>` className
2. **Change grid ratio** — line 107, change `lg:grid-cols-2` to `lg:grid-cols-[1.15fr_0.85fr]`
3. **Change right column padding/sticky** — line 110, change `lg:pl-12` to `lg:pl-16`, `lg:top-6` to `lg:top-8`
4. **Update skeleton** — lines 20–33, mirror the same grid/padding/aspect changes
5. **Translate section headings** — lines 121 and 130, update English text to Vietnamese

#### Key Files Referenced

| File | Purpose |
|---|---|
| `src/pages/ProductDetail.tsx` | Target — edit in place |
| `src/components/product/ProductImageGallery.tsx` | Context — aspect-[4/5] from Prompt 1 |
| `src/components/product/ProductInfo.tsx` | Context — restructured layout from Prompt 2 |
| `src/components/product/ProductDescription.tsx` | Context — rendered in right column |
| `src/components/content/ProductCarousel.tsx` | Context — used for related/category products |

---

## Design Tokens (shared across all prompts)

| Token | Value | Usage |
|---|---|---|
| Background | `#FAFAFA` | Page bg |
| Gold accent | `#C9A96E` | Links, accents |
| Text primary | `#1A1A1A` | Headings, body |
| Heading font | `font-serif` | Product titles |
| Body font | `font-light` (sans) | All other text |
| Border | `border-border` | Dividers, selectors |
| Language | Vietnamese | All UI strings |
| Import alias | `@/` → `src/` | All imports |
| Icon imports | Direct only | `lucide-react/dist/esm/icons/{name}` |
