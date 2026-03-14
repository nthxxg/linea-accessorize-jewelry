
## Prompts 1 & 2: ProductImageGallery + ProductInfo Refinements

Two targeted in-place edits. Both files are fully read — all changes are surgical.

---

### File 1: `src/components/product/ProductImageGallery.tsx`

Three precise changes:

**1. Thumbnail strip** (line 67 — `gap-2` → `gap-3`; lines 72–77 — `border-2` → `border`):
- Line 67: `gap-2` → `gap-3`
- Line 73: `"w-20 h-20 overflow-hidden border-2 transition-colors"` → `"w-20 h-20 overflow-hidden border transition-colors"`
- Lines 74–76 (selected state): `"border-foreground"` stays, unselected: `"border-transparent hover:border-muted-foreground/40"` (was `/50`)

**2. Desktop main image** (line 91 + 97):
- Line 91: `aspect-square` → `aspect-[4/5]`
- Line 97: `group-hover:scale-105` → `group-hover:scale-[1.03]`

**3. Mobile image** (line 106 + 115):
- Line 106: `aspect-square` → `aspect-[4/5]`
- Line 115: `group-hover:scale-105` → `group-hover:scale-[1.03]` (keep consistent)

---

### File 2: `src/components/product/ProductInfo.tsx`

**Import change** (line 13): Add `Sparkles` import after `Ruler`.

**JSX restructuring**:

1. **Concierge link** (lines 130–138): Wrap the `<p>` in a `<div className="border border-border/60 px-4 py-3">` — the `<p>` stays inside.

2. **Product title block** (lines 141–158):
   - Remove the category name `<p>` (lines 142–144)
   - Change h1 class: `font-light` → `font-serif font-normal`
   - Keep the price `<div>` (lines 148–157), add `mt-2` to the outer div

3. **Remove product details block** entirely (lines 160–191 — the `border-b` section with material/weight/color/shortDescription).

4. **Insert two new sections** after the price block, before the metal selector:
   - "Thử Trực Tiếp" button: full-width, `bg-foreground text-background h-12 rounded-none font-light`, Sparkles icon, `onClick` → `toast.info("Tính năng thử trực tiếp sẽ sớm ra mắt!")`
   - Installment row: `<p className="text-sm font-light text-muted-foreground">` with `Trả góp 0% — chỉ từ {formatPrice(Math.round(displayPrice / 12))}/tháng`

**Exact line plan:**
- Line 1: add `import Sparkles from "lucide-react/dist/esm/icons/sparkles";` after line 13
- Lines 129–138 (concierge): wrap in border div
- Lines 141–158 (title+price): remove category p, change h1 class, add mt-2 to price wrapper
- Lines 160–191 (product details): DELETE entire block
- Before line 193 (metal selector): INSERT the two new sections
