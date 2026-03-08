
## Modules 8 & 9: Shopping Guide Page + Blog Section

### Context gathered
- About section layout pattern: `<div className="min-h-screen bg-background"><Header /><div className="flex max-w-7xl mx-auto"><div className="hidden lg:block shrink-0"><AboutSidebar /></div><main className="flex-1 px-6 lg:px-10 py-12">...</main></div><Footer /></div>`
- Gold CSS var: `hsl(var(--gold))`, `#C9A96E` = `36 47% 61%`; gold-foreground = white
- AboutSidebar uses NavLink from react-router-dom with isActive for gold styling
- Available assets: `src/assets/` — pantheon.jpg, eclipse.jpg, halo.jpg, shadowline.jpg, shadowline-1.jpg, oblique.jpg, lintel.jpg, earrings-collection.png, hero-image.png, founders.png etc.
- `public/` — arcus-bracelet.png, span-bracelet.png, earrings-collection.png, rings-collection.png, founders.png
- All components available: Table, Badge, Card, Accordion, Accordion type="multiple"
- `App.tsx` already has FAQ at line 137; needs 3 new routes: `/about/shopping-guide`, `/blog`, `/blog/:slug`
- `AboutSidebar.tsx` currently has 6 items — needs "Shopping Guide" added

---

### Files to Create / Modify

**1. `src/pages/about/ShoppingGuide.tsx` — NEW**

Follows OurStory/FAQ layout exactly. 5 content sections:

**Section 1 — How to Shop** (serif h2 + ShoppingBag icon gold):
- 2×2 grid of step Cards (`rounded-2xl shadow-sm`)
- Each card: gold circle 48px with white step number, lucide icon below (gold 24px), bold title, muted description
- Steps: Browse/Search, Select/Heart, Checkout/CreditCard, Enjoy/Gift

**Section 2 — Payment Options** (serif h2 + Wallet icon):
- 3 Cards in a row (responsive stack via `grid grid-cols-1 md:grid-cols-3 gap-4`)
- Each: icon (gold 32px) + bold title + muted desc + green outline Badge "Available"
- COD/Banknote, VNPay/Smartphone, Card/CreditCard

**Section 3 — Shipping Information** (serif h2 + Truck icon):
- Card containing a `<Table>` with rounded-xl border
- Columns: Method | Delivery Time | Cost | Free Shipping
- 3 rows: Standard/Express/Same Day
- Note below table in muted italic

**Section 4 — Returns & Exchanges** (serif h2 + RotateCcw icon):
- Single Card with `bg-[#FDF8F0]` light gold bg, `rounded-2xl`, bulleted list of 5 items
- Use `<ul>` with `<li>` and custom gold bullet via `before:content-['•'] before:text-[hsl(var(--gold))]`

**Section 5 — Jewelry Care Tips** (serif h2 + Sparkles icon):
- `Accordion type="multiple"` with 5 items, same gold left-border open state as FAQ page (`data-[state=open]:border-l-4 data-[state=open]:border-l-[hsl(var(--gold))]`)

**2. `src/components/about/AboutSidebar.tsx` — EDIT**
Add `{ name: 'Shopping Guide', path: '/about/shopping-guide' }` between FAQ and Store Locator.

**3. `src/pages/Blog.tsx` — NEW (Listing page)**

Mock data at module level — 9 `BlogPost` objects:
```ts
interface BlogPost {
  id: string; slug: string; title: string; excerpt: string;
  content: string; // HTML string mock
  category: 'collections' | 'style-tips' | 'behind-the-scenes' | 'events';
  heroImageUrl: string; author: { name: string; avatarUrl: string; title: string; };
  tags: string[]; readTimeMinutes: number; publishedAt: string; isFeatured?: boolean;
}
```
9 mock posts using existing asset image paths (pantheon.jpg, halo.jpg, eclipse.jpg, shadowline.jpg, oblique.jpg, earrings-collection.png, hero-image.png, circular-collection.png, lintel.jpg all via `src/assets/` imports).

State: `activeCategory: string`, `currentPage: number`

**Page header** — full-width `bg-[#FDF8F0]` banner, centered serif h1 "Journal" + muted subtitle.

**Category filter** — pill buttons row, gold active state. 5 pills: All | Collections | Style Tips | Behind the Scenes | Events.

**Featured article** — first article (or first with `isFeatured: true`). Two-col card (image left 60%, content right 40%), gold "Featured" badge + category badge (outline), serif h2 title, 3-line excerpt, date, "Read More" with ArrowRight icon. Clicking → `useNavigate('/blog/:slug')`.

**Article grid** — 9-per-page (`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`). Non-featured articles shown here. Each card:
- `aspect-video` hero image rounded-t-2xl
- Category Badge outline
- Serif h3 2-line truncate title (`line-clamp-2`)
- Muted 2-line excerpt
- Footer: Avatar circle 24px + author name + "·" + formatted date + "·" + `X min read`
- Hover: `hover:shadow-lg transition-shadow`

**Pagination** — Previous/Next + page numbers using existing `src/components/ui/pagination.tsx` components.

**4. `src/pages/BlogDetail.tsx` — NEW (Detail page)**

Uses `useParams` to get `:slug`, finds article from mock data.

If not found: centered "Article not found" + Back link.

**Breadcrumb** — uses existing `src/components/ui/breadcrumb.tsx` components (already in codebase): Blog > [Category label] > [Title truncated 30 chars]. Separator uses `ChevronRight`.

**Article header** — category Badge (outline, gold border) + date + "X min read", serif h1, author row (Avatar 40px + name bold + title muted).

**Hero image** — `rounded-2xl aspect-[16/7] object-cover w-full`.

**Article body** — `max-w-[720px] mx-auto prose-like styling`:
- Paragraphs: `text-lg leading-relaxed font-light`
- H2s: `font-serif border-l-4 border-[hsl(var(--gold))] pl-4`
- Blockquotes: `italic border-l-4 border-[hsl(var(--gold))] bg-[#FDF8F0] pl-4 py-2`
- Body content is a mock HTML-ish string rendered as structured JSX (not dangerouslySetInnerHTML — use pre-structured content objects instead to avoid XSS)

Actually: store content as an array of content blocks `type: 'paragraph' | 'h2' | 'blockquote' | 'list'` to render cleanly in JSX.

**Tags row** — row of Badge outline rounded-full tags.

**Share buttons** — "Share this article" label + 3 buttons: Link/Copy (toast), Facebook (window.open mock), Twitter (window.open mock). Use `useToast` from `@/hooks/use-toast`.

**Related Articles** — "You May Also Like" (serif h2), 3 cards in a row using same card design as listing page (smaller image + title + excerpt). Filter: same category, exclude current.

**5. `src/App.tsx` — EDIT**
Add 3 imports + 3 routes:
```tsx
import ShoppingGuide from "./pages/about/ShoppingGuide";
import Blog from "./pages/Blog";
import BlogDetail from "./pages/BlogDetail";
// ...
<Route path="/about/shopping-guide" element={<ShoppingGuide />} />
<Route path="/blog" element={<Blog />} />
<Route path="/blog/:slug" element={<BlogDetail />} />
```

---

### Implementation Notes
- All mock images via `import` at file top (e.g., `import pantheonImg from '@/assets/pantheon.jpg'`) — avoids broken paths
- Blog mock: author avatars can use `https://api.dicebear.com/7.x/avataaars/svg?seed=NAME` or colored initials divs as fallback
- Content blocks structure keeps JSX clean and avoids dangerouslySetInnerHTML
- `Link` from react-router-dom for all article navigation
- Share copy URL: `navigator.clipboard.writeText(window.location.href)` then toast
- Related articles: `MOCK_POSTS.filter(p => p.category === post.category && p.id !== post.id).slice(0, 3)`
- Category label map: `{ collections: 'Collections', 'style-tips': 'Style Tips', 'behind-the-scenes': 'Behind the Scenes', events: 'Events' }`
- `formatDate`: `new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(publishedAt))`
