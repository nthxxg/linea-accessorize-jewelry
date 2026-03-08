
## Module 24: Admin Content Management (`/admin/content`)

### Context
- `/admin/content` is already in `AdminLayout.tsx` NAV_SECTIONS and PAGE_TITLES — no layout changes needed
- `App.tsx` needs 1 new import + 1 new `<Route path="content" ...>` inside `/admin`
- Pattern: types → mock data → state → JSX using shadcn Tabs, Dialog, Switch, Badge, Popover/Calendar

---

### Files to Create/Modify

**1. `src/pages/admin/AdminContent.tsx` — NEW**

**Types:**
```ts
interface Banner {
  id: string; title: string; subtitle?: string;
  desktopImageUrl: string; mobileImageUrl?: string;
  linkUrl?: string; buttonLabel?: string;
  displayOrder: number; isActive: boolean;
  startDate?: string; endDate?: string;
}

interface FeaturedSection {
  sectionId: 'featured' | 'new_arrivals' | 'best_sellers';
  label: string; maxCount: number;
  productIds: string[];
}

interface MockProduct {
  id: string; name: string; sku: string;
  category: string; thumbnailUrl: string;
}

interface Announcement {
  message: string;
  bgColor: string; textColor: 'white' | 'black';
  isActive: boolean;
}
```

**Mock data:**
- `MOCK_BANNERS`: 4 banners (e.g. "Summer Collection", "New Arrivals", "Limited Edition", "Free Shipping") with placeholder image URLs, display orders 1–4, mix of active/inactive
- `MOCK_PRODUCTS`: 12 products matching same items from AdminInventory for consistency (name, sku, category, thumbnail from `/public/*.png`)
- `FEATURED_SECTIONS` initial state: 3 sections — "Homepage Featured" (sectionId: 'featured', max 8), "New Arrivals" (max 12), "Best Sellers" (max 12) — each pre-populated with 3–5 productIds

**State:**
```ts
// Tab
const [activeTab, setActiveTab] = useState<'banners' | 'featured' | 'announcements'>('banners')

// Banners
const [banners, setBanners] = useState<Banner[]>(MOCK_BANNERS)
const [bannerDialog, setBannerDialog] = useState(false)
const [editingBanner, setEditingBanner] = useState<Banner | null>(null)
const [deleteBannerTarget, setDeleteBannerTarget] = useState<Banner | null>(null)

// Banner form fields
const [fTitle, fSubtitle, fDesktopImg, fMobileImg, fLink, fBtnLabel, fOrder, fIsActive, fStartDate, fEndDate]

// Featured Products
const [sections, setSections] = useState<FeaturedSection[]>(FEATURED_SECTIONS)
const [productSearch, setProductSearch] = useState<Record<string, string>>({})  // per-section search
const [featuredSaving, setFeaturedSaving] = useState<string | null>(null)  // which section is saving

// Announcements
const [announcement, setAnnouncement] = useState<Announcement>(MOCK_ANNOUNCEMENT)
const [announcementSaving, setAnnouncementSaving] = useState(false)
```

---

### Tab 1 — Banners & Sliders

**Header row:** "Homepage Banners" h2 + badge(count) + "Add Banner" gold Button

**Banner list** (vertical stack of cards):

Each card (`flex items-center gap-4 p-4 border rounded-lg`):
- Drag handle icon (`GripVertical`, muted — visual only, no actual DnD lib needed)
- Thumbnail `120×60` img (`object-cover rounded`)
- Center text block: Title bold + Subtitle muted below + Link URL muted truncated
- Display Order: small inline Input `w-16` (type=number, on change updates order in state)
- Active Switch
- DropdownMenu actions: Edit | Delete

**Add/Edit Banner Dialog (`max-w-[580px]`):**
- Banner Title Input
- Subtitle Input (optional)
- Desktop Image: dashed drop-zone div (click to "upload") — stores a mock URL string. Shows preview `w-full h-32 object-cover rounded` when URL set. Hint: "16:5 ratio recommended"
- Mobile Image: same pattern, hint: "4:3 ratio recommended", `h-24` preview
- Link URL Input (optional)
- Button Label Input (e.g. "Shop Now")
- Display Order number Input
- Active Switch
- Date range: 2-col grid — Start Date Popover+Calendar + End Date Popover+Calendar (both optional)
- Footer: Cancel (ghost) + Save (gold, Loader2 spinner)

**Delete AlertDialog:** "This banner will be permanently removed from the homepage."

---

### Tab 2 — Featured Products

Three sections rendered sequentially (each in a `Card` with `CardHeader` + `CardContent`):

Section header: section label ("Homepage Featured Section" / "New Arrivals Section" / "Best Sellers Section") + count badge e.g. `5 / 8 products selected`

**Searchable add row:**
- Input with Search icon + placeholder "Search product by name or SKU..."
- Filters `MOCK_PRODUCTS` as user types → shows dropdown list (`absolute z-10 bg-background border rounded shadow-md max-h-48 overflow-y-auto`) of matching products not already in the section
- Each dropdown item: thumbnail 32×32 + name bold + sku muted + "Add" button
- On add: if count < max, appends productId to section; if at max → shows toast "Maximum X products reached"

**Selected products grid (`grid grid-cols-4 gap-3 mt-3`):**
Each cell: `relative` div
- `80×80` img thumbnail `object-cover rounded-lg`
- `×` remove button (`absolute -top-1 -right-1 w-5 h-5 rounded-full bg-destructive text-white`)
- Product name below (truncated, text-xs muted)

**Save button** (gold, per section, with Loader2 spinner on `featuredSaving === sectionId`)

---

### Tab 3 — Announcements

Single `Card` with announcement bar settings:

**Preview strip** (mock live preview at top of card):
```
div with dynamic bg color, text color, centered text — "This is how it will look on the site"
```

**Form:**
- Message Input (full width), placeholder "e.g. Free shipping on orders over ₫500,000"
- Background Color: label + 5 swatch buttons (gold `#C9A96E`, black `#1A1A1A`, green `#16a34a`, red `#dc2626`, blue `#2563eb`) — active swatch has ring border
- Text Color: 2 radio-style buttons: ⬜ White | ⬛ Black (inline flex with colored dot)  
- Show on site Switch + label "Display announcement bar on storefront"
- "Save Changes" gold button (Loader2 spinner on saving)

---

### File 2: `src/App.tsx` — add 1 route

```tsx
import AdminContent from "./pages/admin/AdminContent";

// Inside <Route path="/admin" ...>:
<Route path="content" element={<AdminContent />} />
```

---

### Implementation notes
- No actual file upload needed — desktop/mobile image fields accept a URL string input as mock (with a small "or paste URL" input below the drop zone)
- The drop zone is a styled `div` with `onClick` that focuses a hidden URL input — on change it sets the preview
- Product search dropdown: `useMemo` filter over `MOCK_PRODUCTS` based on per-section search string, filtered to exclude already-selected IDs
- For the 4-column grid on featured products: when < 4 products selected, remaining slots shown as dashed placeholder cells  
- Announcement preview strip updates live as user types message / changes colors
- `useToast` for "Saved!" feedback on each section's Save button (mock 500ms delay with `setTimeout`)
- `GripVertical` from lucide for the drag handle (visual only)
