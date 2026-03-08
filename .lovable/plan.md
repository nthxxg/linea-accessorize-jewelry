
## Analysis

**Existing patterns established:**
- Account pages: `px-10 py-10` padding, `rounded-2xl shadow-sm` cards, `hsl(var(--gold))` gold accent, `font-serif` headings, `toast` from `sonner`
- Wishlist route `/wishlist` does NOT exist yet — needs to be a full-width page (Header + Footer), NOT inside AccountLayout (no sidebar per spec)
- `App.tsx` needs `/wishlist` route added (public) 
- `ReviewProduct.tsx` already exists — spec says "replace/upgrade" it with the richer Write Review dialog; the `ProductDescription.tsx` imports and uses it, so we replace the file in-place
- `AccountSidebar` has no Wishlist link — spec says no sidebar for wishlist page (full-width), so no sidebar change needed
- Gold CSS var `--gold: 36 47% 61%` available. `toast` from `sonner`
- All ShadcnUI components already installed: Dialog, Badge, Checkbox, Input, Textarea, Separator, Skeleton

---

## Files to Create / Modify

### 1. `src/pages/Wishlist.tsx` — NEW full-width page

**Mock data (8 items):**
```ts
const MOCK_WISHLIST: WishlistItem[] = [
  { id: "w1", productId: "p1", name: "Pantheon Earrings", brand: "Linea", price: 2_850_000, imageUrl: "/src/assets/organic-earring.png", stock: 5 },
  { id: "w2", productId: "p2", name: "Eclipse Necklace", brand: "Aurelius", price: 4_200_000, imageUrl: "/src/assets/eclipse.jpg", stock: 0 },
  // ... 6 more using existing assets
]
```

**State:**
- `useState<WishlistItem[]>(items)` — drives the grid
- `useState<Set<string>>(removingIds)` — tracks cards mid-removal animation
- `useState<Set<string>>(addedToCart)` — tracks "Added ✓" 2s state per product

**Remove animation approach:** 
- On heart click → add `id` to `removingIds` set (triggers CSS class `opacity-0 scale-95 pointer-events-none transition-all duration-300`)
- After 300ms timeout → filter item from `items` array
- Card wrapper uses `transition-all duration-300` with conditional scale/opacity classes

**Layout:**
```
<div min-h-screen bg-[#FAFAFA]>
  <Header />
  <main px-6 py-10 max-w-7xl mx-auto>
    {/* Page header */}
    <div flex items-baseline gap-3 mb-8>
      <h1 font-serif text-2xl> My Wishlist </h1>
      <Badge muted> {items.length} items </Badge>
    </div>

    {/* Empty state */}
    {items.length === 0 && (
      <div flex flex-col items-center py-24>
        <Heart size=64 stroke-muted />
        <h2 font-serif> Your wishlist is empty </h2>
        <p muted> Start adding items you love </p>
        <Button gold onClick→navigate('/category/rings')> Browse Products </Button>
      </div>
    )}

    {/* Grid */}
    <div grid grid-cols-2 md:grid-cols-4 gap-6>
      {items.map(item => (
        <div key=item.id className={cn("transition-all duration-300", removing && "opacity-0 scale-95")}>
          {/* Image wrapper */}
          <div relative aspect-square rounded-xl overflow-hidden>
            <img object-cover />
            {/* Out of stock overlay */}
            {item.stock === 0 && (
              <div absolute inset-0 bg-black/40 flex items-center justify-center>
                <Badge> Out of Stock </Badge>
              </div>
            )}
            {/* Heart remove button */}
            <button absolute top-2 right-2 h-8 w-8 rounded-full bg-white/80 flex items-center justify-center onClick=handleRemove>
              <Heart size=16 fill gold color gold />
            </button>
          </div>
          {/* Product info */}
          <p text-xs muted mt-2> {brand} </p>
          <p font-semibold text-sm line-clamp-2> {name} </p>
          <p gold text-sm> ₫{price.toLocaleString('vi-VN')} </p>
          {/* Add to cart */}
          <Button full-width mt-3 gold disabled={stock===0} onClick=handleAddToCart>
            {addedToCart.has(id) ? "Added ✓" : stock===0 ? "Out of Stock" : "Add to Cart"}
          </Button>
        </div>
      ))}
    </div>
  </main>
  <Footer />
</div>
```

**Add to cart handler:** adds id to `addedToCart` set → after 2s removes it.

---

### 2. `src/components/product/ReviewProduct.tsx` — REPLACE (upgrade in-place)

The existing file is a minimal dialog. Replace entirely with the richer spec.

**State:**
- `rating: number` (0-5, selected)
- `hoverRating: number` (0-5, hover)
- `title: string`
- `text: string`
- `photos: { file: File; preview: string }[]` (max 5)
- `submitting: boolean`
- `submitted: boolean` (success state)
- `isOpen: boolean`

**Star rating logic:**
- 5 SVG stars, 40px each (`w-10 h-10`)
- `onMouseEnter` sets `hoverRating`, `onMouseLeave` resets to 0
- Fill: gold if `star <= (hoverRating || rating)`
- Dynamic label array: `["", "Poor", "Fair", "Good", "Very Good", "Excellent"]`

**Photo upload grid:**
- `useRef<HTMLInputElement>` for hidden file input
- 5 boxes in a flex row (80×80px each, dashed border)
- Box 0 (if photos.length < 5): camera icon + "Add Photo"
- Filled boxes: show `<img src=preview>` + `×` remove button
- On file select: validate size ≤ 5MB, create preview via `URL.createObjectURL`, push to photos array

**Validation (on submit, not react-hook-form — simple useState):**
- `rating === 0` → show "Please select a rating" error
- `text.trim().length < 20` → show "Review must be at least 20 characters" error

**Submit handler:**
- Sets `submitting=true`, waits 1.5s, sets `submitted=true`
- After 2s auto-closes: `setIsOpen(false)`, then resets all state (300ms after close for smooth exit)

**Success state (when `submitted=true`):**
```
<div flex flex-col items-center py-8>
  <div circle bg-green-100 p-4> <Check size=32 green /> </div>
  <h3 font-serif mt-4> Thank you for your review! </h3>
  <p muted text-sm mt-1> Your review is pending approval </p>
</div>
```

**Product info shown in dialog header area:**
```tsx
// Props: productName, productImage (optional)
interface ReviewProductProps {
  productName?: string;
  productImage?: string;
}
```
Mock defaults: `productName = "Pantheon Earrings"`, `productImage = undefined`

**Dialog layout:**
```
<Dialog sm:max-w-lg>
  <DialogHeader>
    <DialogTitle font-serif> Write a Review </DialogTitle>
    {/* Product recap */}
    <div flex items-center gap-3 mt-2>
      {productImage && <img 48px rounded>}
      <p text-sm muted> {productName} </p>
    </div>
  </DialogHeader>

  {submitted ? <SuccessState /> : (
    <div space-y-5>
      {/* 1. Star rating */}
      <div>
        <label> Rating * </label>
        <div flex gap-1>
          {[1,2,3,4,5].map(star => <StarButton />)}
        </div>
        {ratingLabel && <p text-sm gold> {ratingLabel} </p>}
        {ratingError && <p text-sm destructive> {ratingError} </p>}
      </div>

      {/* 2. Verified Purchase badge */}
      <Badge green> ✓ Verified Purchase </Badge>

      {/* 3. Review title */}
      <div>
        <label> Review Title (optional) </label>
        <Input value=title onChange=setTitle placeholder="Summarize your experience" />
      </div>

      {/* 4. Review text */}
      <div>
        <label> Review * </label>
        <div relative>
          <Textarea rows=4 maxLength=500 value=text onChange=setText />
          <span absolute bottom-2 right-2 text-xs muted> {text.length} / 500 </span>
        </div>
        {textError && <p text-sm destructive> {textError} </p>}
      </div>

      {/* 5. Photo upload */}
      <div>
        <label> Photos (optional) </label>
        <div flex gap-2>
          {/* Filled photos */}
          {photos.map((p, i) => (
            <div relative 80px>
              <img preview />
              <button × absolute top-0 right-0 onClick=removePhoto(i) />
            </div>
          ))}
          {/* Add button (if < 5) */}
          {photos.length < 5 && (
            <button 80px dashed onClick=openFileInput>
              <Camera size=20 muted />
              <span text-xs muted> Add Photo </span>
            </button>
          )}
        </div>
        <input ref=fileRef type=file accept=image/* hidden onChange=handleFileChange />
      </div>
    </div>
  )}

  <DialogFooter>
    <Button ghost onClick=closeDialog> Cancel </Button>
    <Button gold disabled=submitting onClick=handleSubmit>
      {submitting ? <Loader2 animate-spin /> : "Submit Review"}
    </Button>
  </DialogFooter>
</Dialog>
```

---

### 3. `src/App.tsx` — add `/wishlist` route

```tsx
import Wishlist from "./pages/Wishlist";
// ...
<Route path="/wishlist" element={<Wishlist />} />
```
Place it alongside `/search` in the public routes section.

---

## Key Implementation Notes

- **Remove animation:** uses `transition-all duration-300 ease-out` with `opacity-0 scale-95` class applied before DOM removal. A `setTimeout(300)` fires actual `setItems` filter.
- **"Added ✓" state:** `Set<string>` in state, `setTimeout(2000)` removes the ID.
- **Out of stock overlay:** `absolute inset-0 bg-black/40 rounded-xl flex items-center justify-center`
- **Heart button:** `Heart` from lucide-react with `fill="hsl(var(--gold))"` and `color="hsl(var(--gold))"` props
- **Star hover/select:** separate `hoverRating` and `rating` state; display uses `hoverRating || rating` for visual fill
- **Photo validation:** `if (file.size > 5 * 1024 * 1024) return` — silently skip oversized files (or show brief toast)
- **Auto-close after success:** `useEffect` watching `submitted` — when true, `setTimeout(2000, () => setIsOpen(false))`, then another `setTimeout(2300, resetAll)`
- **No new dependencies** — all ShadcnUI components and lucide-react icons already installed
