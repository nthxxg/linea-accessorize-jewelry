
## Modules 10 & 11: Notification Center + Admin Layout

### Context Assessment
- **Existing patterns**: `px-10 py-10` padding, `rounded-2xl shadow-sm` cards, `hsl(var(--gold))` accent (`--gold: 36 47% 61%`), `font-serif` headings, `toast` from `sonner`
- **App.tsx**: `/notifications` and `/admin` routes don't exist — both need adding
- **Module 10 (Notifications)**: Full-width page with Header + Footer, similar to Wishlist page structure (no sidebar)
- **Module 11 (Admin Layout)**: Brand new `/admin/*` wrapper with its own dark sidebar — completely separate from the customer `AccountLayout`
- All needed ShadcnUI components already installed: `Tabs`, `Separator`, `Badge`, `Sheet`, `Avatar`, `DropdownMenu`, `Tooltip`

---

## Files to Create / Modify

### 1. `src/pages/Notifications.tsx` — NEW

**Mock data (8 notifications, mixed types/read states):**
```ts
const MOCK_NOTIFICATIONS: Notification[] = [
  { id: "n1", type: "order", title: "Order Shipped", message: "Your order #ORD-2024-001 has been shipped...", isRead: false, createdAt: "2025-01-15T10:00:00Z", linkTo: "/account/orders/1" },
  { id: "n2", type: "promotion", title: "Spring Sale", message: "Up to 30% off on all rings...", isRead: false, createdAt: "2025-01-14T08:00:00Z" },
  { id: "n3", type: "system", title: "Profile Updated", message: "Your profile was updated successfully.", isRead: true, createdAt: "2025-01-10T12:00:00Z" },
  // ...5 more
]
```

**State:**
- `useState<Notification[]>(notifications)` — drives list
- `activeTab: 'all' | 'unread' | 'orders' | 'promotions' | 'system'`

**Tab filtering** (derived, no extra state):
```ts
const filtered = useMemo(() => {
  if (tab === "all") return notifications;
  if (tab === "unread") return notifications.filter(n => !n.isRead);
  return notifications.filter(n => n.type === tab.slice(0, -1)); // "orders" → "order"
}, [notifications, tab]);
```
Wait: tabs are "orders"/"promotions"/"system" → map to types "order"/"promotion"/"system". Use explicit mapping.

**Mark as read**: click row → `setNotifications(prev => prev.map(n => n.id === id ? {...n, isRead: true} : n))`

**Mark all as read**: maps all to `isRead: true`

**Time ago helper:**
```ts
function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  if (hours < 48) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
```

**Icon config by type:**
```ts
const TYPE_CONFIG = {
  order: { icon: Package, bg: "bg-[hsl(var(--gold)/0.15)]", color: "hsl(var(--gold))" },
  promotion: { icon: Tag, bg: "bg-pink-100", color: "#ec4899" },
  system: { icon: Bell, bg: "bg-gray-100", color: "#6b7280" },
}
```

**Layout:**
```
<div min-h-screen bg-[#FAFAFA]>
  <Header />
  <main max-w-[680px] mx-auto px-6 py-10>
    {/* Header row */}
    <div flex items-center justify-between mb-6>
      <h1 font-serif text-2xl> Notifications </h1>
      <Button variant="ghost" size="sm" disabled={unreadCount===0} onClick=markAllRead>
        Mark All as Read
      </Button>
    </div>

    {/* Filter Tabs */}
    <Tabs value=activeTab onValueChange=setActiveTab className="mb-0">
      <TabsList> All | Unread | Orders | Promotions | System </TabsList>
    </Tabs>
    <Separator className="mb-4" />

    {/* Notification list */}
    {filtered.length === 0 ? (
      <EmptyState />
    ) : (
      <div className="rounded-2xl overflow-hidden border border-border">
        {filtered.map((n, i) => (
          <>
            <div
              key=n.id
              onClick=handleMarkRead(n.id)
              className={cn(
                "flex items-start gap-4 px-5 py-4 cursor-pointer transition-colors",
                n.isRead ? "bg-white hover:bg-gray-50" : "bg-[#FDF8F0] hover:bg-[#FAF3E5]"
              )}
            >
              {/* Icon circle */}
              <div className={cn("w-12 h-12 rounded-full flex items-center justify-center shrink-0", config.bg)}>
                <Icon size=20 color=config.color />
              </div>
              {/* Content */}
              <div flex-1 min-w-0>
                <p className={cn("text-sm", n.isRead ? "font-normal" : "font-semibold")}>{n.title}</p>
                <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">{n.message}</p>
                <p className="text-xs text-muted-foreground mt-1">{timeAgo(n.createdAt)}</p>
              </div>
              {/* Unread dot */}
              {!n.isRead && (
                <div className="w-2 h-2 rounded-full mt-2 shrink-0" style={{ background: "hsl(var(--gold))" }} />
              )}
            </div>
            {i < filtered.length - 1 && <Separator />}
          </>
        ))}
      </div>
    )}
  </main>
  <Footer />
</div>
```

**Empty state:**
```
<div flex flex-col items-center py-20>
  <Bell size=48 className="text-muted-foreground mb-4" />
  <p font-serif text-lg> No notifications </p>
  <p text-sm text-muted-foreground> { tab-specific description } </p>
</div>
```

---

### 2. `src/pages/admin/AdminLayout.tsx` — NEW

**Sidebar nav config:**
```ts
const NAV_SECTIONS = [
  { label: "OVERVIEW",    items: [{ label: "Dashboard",       icon: LayoutDashboard, href: "/admin" }] },
  { label: "CATALOG",     items: [{ label: "Products", icon: Package }, { label: "Categories", icon: Tag }, { label: "Brands", icon: Bookmark }] },
  { label: "COMMERCE",    items: [{ label: "Orders", icon: ShoppingBag }, { label: "Customers", icon: Users }, { label: "Vouchers", icon: Ticket }] },
  { label: "OPERATIONS",  items: [{ label: "Inventory", icon: Warehouse }, { label: "Suppliers", icon: Truck }, { label: "Staff", icon: UserCog }] },
  { label: "ANALYTICS",   items: [{ label: "Reports", icon: BarChart2 }] },
  { label: "SETTINGS",    items: [{ label: "System Settings", icon: Settings }, { label: "Content", icon: FileText }] },
]
```

**State:**
- `collapsed: boolean` — sidebar expanded (240px) vs. collapsed (64px)
- `mobileOpen: boolean` — Sheet open on mobile
- `page: string` — current page title (derived from pathname or "Dashboard" default)

**Sidebar layout (desktop):**
```
<aside
  className={cn(
    "fixed inset-y-0 left-0 z-40 flex flex-col bg-[#1A1A1A] transition-all duration-200",
    collapsed ? "w-16" : "w-60"
  )}
>
  {/* Logo area */}
  <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
    {!collapsed && <span className="font-serif text-[hsl(var(--gold))] text-lg">Linea Admin</span>}
    {collapsed && <span className="font-serif text-[hsl(var(--gold))] text-lg mx-auto">L</span>}
    {!collapsed && (
      <button onClick=toggleCollapse className="text-white/50 hover:text-white">
        <ChevronLeft size=18 />
      </button>
    )}
  </div>
  {collapsed && (
    <button onClick=toggleCollapse className="w-full flex items-center justify-center py-2 text-white/50 hover:text-white">
      <ChevronRight size=18 />
    </button>
  )}

  {/* Nav sections */}
  <nav className="flex-1 overflow-y-auto py-4 space-y-6">
    {NAV_SECTIONS.map(section => (
      <div key=section.label>
        {!collapsed && (
          <p className="px-4 text-[10px] tracking-widest uppercase text-white/30 mb-2">{section.label}</p>
        )}
        {section.items.map(item => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Tooltip key=item.label delayDuration=0>
              <TooltipTrigger asChild>
                <Link
                  to={item.href ?? `/admin/${item.label.toLowerCase().replace(" ", "-")}`}
                  className={cn(
                    "flex items-center gap-3 px-4 py-2.5 text-sm transition-colors relative",
                    "text-white/60 hover:text-white hover:bg-white/5",
                    isActive && "text-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.1)] border-l-4 border-[hsl(var(--gold))] pl-3"
                  )}
                >
                  <item.icon size=18 />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              </TooltipTrigger>
              {collapsed && (
                <TooltipContent side="right">{item.label}</TooltipContent>
              )}
            </Tooltip>
          );
        })}
      </div>
    ))}
  </nav>
</aside>
```

**Top bar (fixed, full-width):**
```
<header
  className={cn(
    "fixed top-0 right-0 z-30 h-16 bg-white border-b border-border flex items-center px-6 gap-4 transition-all duration-200",
    collapsed ? "left-16" : "left-60"
  )}
>
  {/* Mobile hamburger */}
  <button className="lg:hidden" onClick={() => setMobileOpen(true)}>
    <Menu size=20 />
  </button>

  {/* Page title */}
  <h1 className="font-semibold text-foreground flex-1">{pageTitle}</h1>

  {/* Right actions */}
  <button className="p-2 text-muted-foreground hover:text-foreground"><Search size=18 /></button>
  <button className="p-2 text-muted-foreground hover:text-foreground relative">
    <Bell size=18 />
    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
  </button>
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Avatar className="h-8 w-8 cursor-pointer">
        <AvatarFallback className="bg-[hsl(var(--gold)/0.1)] text-[hsl(var(--gold))] text-xs font-semibold">LA</AvatarFallback>
      </Avatar>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem>My Profile</DropdownMenuItem>
      <DropdownMenuItem>View Store</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem className="text-destructive">Sign Out</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</header>
```

**Content area:**
```
<main
  className={cn(
    "min-h-screen pt-16 transition-all duration-200 bg-[#F5F5F5]",
    collapsed ? "ml-16" : "ml-60"
  )}
>
  <div className="p-6">
    <Outlet />
  </div>
</main>
```

**Mobile Sheet:**
```
<Sheet open=mobileOpen onOpenChange=setMobileOpen>
  <SheetContent side="left" className="w-60 bg-[#1A1A1A] p-0">
    {/* Same nav sections, never collapsed */}
  </SheetContent>
</Sheet>
```

**Placeholder page** — `src/pages/admin/AdminDashboard.tsx`:
```tsx
export default function AdminDashboard() {
  return (
    <div>
      <h2 className="font-serif text-xl text-foreground mb-2">Dashboard</h2>
      <p className="text-muted-foreground text-sm">Admin dashboard content coming soon.</p>
    </div>
  );
}
```

**Page title derivation** — `useLocation` + map:
```ts
const PAGE_TITLES: Record<string, string> = {
  "/admin": "Dashboard", "/admin/products": "Products",
  "/admin/categories": "Categories", ... 
};
const pageTitle = PAGE_TITLES[pathname] ?? "Admin";
```

---

### 3. `src/App.tsx` — add 2 routes

```tsx
import Notifications from "./pages/Notifications";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";

// Public routes:
<Route path="/notifications" element={<Notifications />} />

// Admin routes (public for now, no auth guard per spec):
<Route path="/admin" element={<AdminLayout />}>
  <Route index element={<AdminDashboard />} />
</Route>
```

---

## Implementation Notes

- Admin sidebar uses `position: fixed` so it stays visible on scroll; content area uses `ml-60` / `ml-16` margins that match the sidebar width with a `transition-all duration-200` for the collapse animation
- `TooltipProvider` already wraps the app globally (in `App.tsx`) — Tooltip components in sidebar will work without adding a new provider
- Dark sidebar text colors: `text-white/60` default, `text-white` hover, `text-[hsl(var(--gold))]` active
- The `collapsed` state also affects the topbar `left-*` offset so the topbar always starts exactly where the sidebar ends
- Mobile: sidebar is entirely `hidden lg:flex` (CSS), Sheet opens separately on hamburger click
- `<Outlet />` renders child routes inside the admin content area; `AdminDashboard` serves as the index route placeholder
