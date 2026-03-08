
## Modules 4 & 5: Product Comparison Page + Report Review Dialog

### Context
- `/compare` route does NOT exist in `App.tsx` yet — needs new page + route
- `ReportReviewDialog` is a new standalone component to insert into `ProductDescription.tsx` alongside each review
- Gold CSS var: `hsl(var(--gold))` = `#C9A96E`, existing pattern for gold buttons: `bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))]`
- `Command` component available in `src/components/ui/command.tsx`
- `RadioGroup` + `RadioGroupItem` available in `src/components/ui/radio-group.tsx`
- `Tooltip` + `TooltipContent` + `TooltipTrigger` available from `src/components/ui/tooltip.tsx`
- Existing review mock data in `ProductDescription.tsx` (Sarah M., Emma T., Jessica R.) — `ReportReviewDialog` drops in per review
- `useToast` import: `@/hooks/use-toast`

---

### Files to Create / Modify

**1. `src/pages/Compare.tsx` — NEW**

Types:
```ts
interface CompareProduct {
  id: string; name: string; brand: string; category: string;
  price: number; imageUrl: string; material: string; color: string;
  weight: number; rating: number; reviewCount: number;
  stockQuantity: number; description: string;
}
```

Mock data — 6 products using existing asset paths:
- Pantheon Earrings, Eclipse Necklace, Halo Ring, Arcus Bracelet, Shadowline Ring, Oblique Earrings

State:
- `selected: CompareProduct[]` (starts with first 2 for demo)
- `dialogOpen: boolean`
- `searchQuery: string`

**Layout:**
```
<div className="min-h-screen bg-[#FAFAFA]">
  <Header />  {/* real Header component */}
  <main className="max-w-7xl mx-auto px-6 py-10">
    <h1 className="font-serif ...">Compare Products</h1>
    <p className="text-muted-foreground ...">Select up to 4 products...</p>
    
    {selected.length === 0 ? <EmptyState /> : <CompareTable />}
  </main>
  <Footer />
</div>
```

**Empty state:** Scale icon (lucide) centered, serif h2 "Start Comparing", muted subtitle, gold "Add Your First Product" button.

**Compare Table** (Card > overflow-x-auto > Table):

Row structure — first column is sticky label column (180px, bg-gray-50), then 2–4 product columns (220px each) + optional "Add Product" column.

Product column header (inside `<TableHead>`):
- × button top-right (absolute position within header cell)
- 120×120 img centered, rounded-xl
- Product name bold 2-line truncate
- Price in `text-[hsl(var(--gold))]`
- "Add to Cart" gold button full-width small

Attribute rows (alternating `bg-white` / `bg-gray-50` via even/odd):
```
const ATTRIBUTES = [
  { key: 'brand', label: 'Brand', render: (p) => p.brand },
  { key: 'category', label: 'Category', render: (p) => <Badge variant="outline">{p.category}</Badge> },
  { key: 'material', label: 'Material', render: (p) => p.material },
  { key: 'color', label: 'Color', render: (p) => <div className="flex items-center gap-2"><span className="w-4 h-4 rounded-full inline-block" style={{background: colorMap[p.color]}} />{p.color}</div> },
  { key: 'weight', label: 'Weight', render: (p) => `${p.weight}g` },
  { key: 'rating', label: 'Rating', render: (p) => <StarRow rating={p.rating} /> },
  { key: 'reviews', label: 'Reviews', render: (p) => `${p.reviewCount} reviews` },
  { key: 'stock', label: 'Stock', render: (p) => p.stockQuantity > 0 ? <span className="text-green-600">In Stock</span> : <span className="text-red-500">Out of Stock</span> },
  { key: 'description', label: 'Description', render: (p) => <p className="text-xs text-muted-foreground line-clamp-3">{p.description}</p> },
]
```

"Add Product" empty column (when < 4 selected):
- Dashed gold border, rounded-xl, centered Plus icon (gold), "Add Product" text
- onClick → `setDialogOpen(true)`

**Add Product Command Dialog** (`max-w-[480px]`):
- `CommandInput` "Search products to compare..."
- `CommandList` with up to 10 products filtered by searchQuery
- Each item: thumbnail 32×32 + name + price
- Already-added: disabled + "Already comparing" badge outline
- `CommandEmpty` for no results

**Route in App.tsx:**
```tsx
import Compare from "./pages/Compare";
// ...
<Route path="/compare" element={<Compare />} />
```

---

**2. `src/components/product/ReportReviewDialog.tsx` — NEW**

Props:
```ts
interface ReportReviewDialogProps {
  reviewId: string;
  reviewerName: string;
  rating: number;
  reviewText: string;
  isReported?: boolean;
  onReport?: (data: ReportReviewData) => void;
}

interface ReportReviewData {
  reviewId: string;
  reason: 'spam' | 'inappropriate' | 'fake' | 'harassment' | 'other';
  details?: string;
}
```

State: `open`, `reported` (starts from `isReported` prop), `reason`, `details`, `submitting`

**Trigger button:**
```tsx
<Tooltip>
  <TooltipTrigger asChild>
    <Button
      variant="ghost" size="icon"
      className="h-8 w-8 text-muted-foreground hover:text-red-500"
      disabled={reported}
      onClick={() => setOpen(true)}
    >
      <Flag size={16} className={reported ? "fill-muted-foreground" : ""} />
    </Button>
  </TooltipTrigger>
  <TooltipContent>{reported ? "Already reported" : "Report this review"}</TooltipContent>
</Tooltip>
```

**Dialog** (`max-w-[440px]`):
- Header: serif "Report Review" + muted subtitle
- Review preview Card: reviewer name + 3 stars rendered + first line of reviewText truncated
- RadioGroup of 5 reasons (spam/inappropriate/fake/harassment/other) — selected uses `accent-[hsl(var(--gold))]` styling via className
- Textarea (3 rows, 500 char max) with character counter bottom-right
- Footer: Cancel ghost + Submit gold (disabled until reason selected, Loader2 spinner 1.5s)
- On success: toast "Report submitted. Thank you for helping keep our community safe." → reported=true
- On "error" (simulated 10% chance): toast "Something went wrong. Please try again."

**3. `src/components/product/ProductDescription.tsx` — EDIT**

Import `ReportReviewDialog` and add it inline next to each review's reviewer name:
```tsx
// Each review block — add flag button:
<div className="flex items-center justify-between">
  <div className="flex items-center gap-2">
    {/* stars */}
    <span className="text-sm font-light text-muted-foreground">{reviewerName}</span>
  </div>
  <ReportReviewDialog
    reviewId="review-1"
    reviewerName="Sarah M."
    rating={5}
    reviewText="Absolutely stunning earrings!..."
  />
</div>
```

No other changes to ProductDescription.

---

### Notes
- `StarRow` inline helper: renders 5 SVG stars, filled count = `Math.floor(rating)`, half = fractional check — or simpler: fill all stars up to `Math.round(rating)`
- Color swatch map for CompareProduct.color: `{ Gold: '#C9A96E', Silver: '#A8A8A8', 'Rose Gold': '#E8A49C', Black: '#1A1A1A', White: '#F5F5F5' }`
- `formatVND` helper: `new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n)`
- The Command Dialog uses `shouldFilter={false}` with manual `useMemo` filtering over mock products
- `Compare.tsx` uses real `<Header />` and `<Footer />` (already imported from existing components)
- No routing/auth changes needed beyond the one new `<Route path="/compare">`
