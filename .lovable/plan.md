
All 6 changes are clear from reading the file. Here's the exact surgical edit plan:

**File: `src/pages/ProductDetail.tsx`**

**Change 1 — Skeleton** (lines 20–33): 
- Line 20: add `max-w-[1400px] mx-auto` to section
- Line 21: `lg:grid-cols-2` → `lg:grid-cols-[1.15fr_0.85fr]`
- Line 23: `aspect-square` → `aspect-[4/5]`
- Line 25: `lg:pl-12` → `lg:pl-16`

**Change 2 — Product section** (line 77): add `max-w-[1400px] mx-auto` to section className

**Change 3 — Grid** (line 107): `lg:grid-cols-2` → `lg:grid-cols-[1.15fr_0.85fr]`

**Change 4 — Right column** (line 110): `lg:pl-12` → `lg:pl-16`, `lg:top-6` → `lg:top-8`

**Change 5 — "You might also like"** (line 120): text → `Bạn cũng có thể thích`

**Change 6 — "Our other..."** (lines 129–131): text → `{product.category.name} khác của chúng tôi`

All changes are in a single file, 6 targeted line edits — no logic, imports, or component structure touched.
