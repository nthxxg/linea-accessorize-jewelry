import { useState } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Tag,
  Bookmark,
  ShoppingBag,
  Users,
  Ticket,
  Warehouse,
  Truck,
  UserCog,
  BarChart2,
  Settings,
  FileText,
  Shield,
  ChevronLeft,
  ChevronRight,
  Menu,
  Search,
  Bell,
  Megaphone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// ─── Nav config ───────────────────────────────────────────────────────────────

type NavItem = {
  label: string;
  icon: React.ElementType;
  href: string;
};

type NavSection = {
  label: string;
  items: NavItem[];
};

const NAV_SECTIONS: NavSection[] = [
  {
    label: "OVERVIEW",
    items: [{ label: "Dashboard", icon: LayoutDashboard, href: "/admin" }],
  },
  {
    label: "CATALOG",
    items: [
      { label: "Products", icon: Package, href: "/admin/products" },
      { label: "Categories", icon: Tag, href: "/admin/categories" },
      { label: "Brands", icon: Bookmark, href: "/admin/brands" },
    ],
  },
  {
    label: "COMMERCE",
    items: [
      { label: "Orders",    icon: ShoppingBag, href: "/admin/orders" },
      { label: "Customers", icon: Users,       href: "/admin/customers" },
      { label: "Vouchers",  icon: Ticket,      href: "/admin/vouchers" },
      { label: "Marketing", icon: Megaphone,   href: "/admin/marketing" },
    ],
  },
  {
    label: "OPERATIONS",
    items: [
      { label: "Inventory", icon: Warehouse, href: "/admin/inventory" },
      { label: "Suppliers", icon: Truck, href: "/admin/suppliers" },
      { label: "Staff", icon: UserCog, href: "/admin/staff" },
    ],
  },
  {
    label: "ANALYTICS",
    items: [{ label: "Reports", icon: BarChart2, href: "/admin/reports" }],
  },
  {
    label: "SETTINGS",
    items: [
      { label: "System Settings", icon: Settings, href: "/admin/settings" },
      { label: "Content",         icon: FileText,  href: "/admin/content" },
      { label: "Audit Logs",      icon: Shield,    href: "/admin/audit-logs" },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/products": "Products",
  "/admin/categories": "Categories",
  "/admin/brands": "Brands",
  "/admin/orders": "Orders",
  "/admin/customers": "Customers",
  "/admin/vouchers": "Vouchers",
  "/admin/inventory": "Inventory",
  "/admin/suppliers": "Suppliers",
  "/admin/staff": "Staff",
  "/admin/reports": "Reports",
  "/admin/settings": "System Settings",
  "/admin/content": "Content",
  "/admin/marketing": "Marketing",
  "/admin/audit-logs": "Audit Logs",
};

// ─── Sidebar nav list (shared between desktop & mobile sheet) ─────────────────

function SidebarNav({
  collapsed = false,
  onLinkClick,
}: {
  collapsed?: boolean;
  onLinkClick?: () => void;
}) {
  const { pathname } = useLocation();

  return (
    <nav className="flex-1 overflow-y-auto py-4">
      {NAV_SECTIONS.map((section) => (
        <div key={section.label} className="mb-5">
          {!collapsed && (
            <p className="px-4 text-[10px] tracking-widest uppercase text-white/30 mb-1">
              {section.label}
            </p>
          )}
          {section.items.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/admin" && pathname.startsWith(item.href + "/"));
            const Icon = item.icon;

            const linkEl = (
              <Link
                to={item.href}
                onClick={onLinkClick}
                className={cn(
                  "flex items-center gap-3 py-2.5 text-sm transition-colors relative",
                  collapsed ? "justify-center px-0" : "px-4",
                  isActive
                    ? "text-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.12)] border-l-4 border-[hsl(var(--gold))] pl-3"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                )}
              >
                <Icon size={18} />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={item.label} delayDuration={0}>
                  <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                  <TooltipContent side="right" className="text-xs">
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return <div key={item.label}>{linkEl}</div>;
          })}
        </div>
      ))}
    </nav>
  );
}

// ─── Main layout ──────────────────────────────────────────────────────────────

export default function AdminLayout() {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageTitle = PAGE_TITLES[pathname] ?? "Admin";

  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      {/* ── Desktop Sidebar ── */}
      <aside
        className={cn(
          "hidden lg:flex fixed inset-y-0 left-0 z-40 flex-col bg-[#1A1A1A] transition-all duration-200",
          collapsed ? "w-16" : "w-60"
        )}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10 shrink-0">
          {collapsed ? (
            <span className="font-serif text-[hsl(var(--gold))] text-lg mx-auto">
              L
            </span>
          ) : (
            <>
              <span className="font-serif text-[hsl(var(--gold))] text-lg tracking-wide">
                Linea Admin
              </span>
              <button
                onClick={() => setCollapsed(true)}
                className="text-white/40 hover:text-white transition-colors ml-2 shrink-0"
                aria-label="Collapse sidebar"
              >
                <ChevronLeft size={16} />
              </button>
            </>
          )}
        </div>

        {/* Expand button when collapsed */}
        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            className="w-full flex items-center justify-center py-2.5 text-white/40 hover:text-white transition-colors border-b border-white/10"
            aria-label="Expand sidebar"
          >
            <ChevronRight size={16} />
          </button>
        )}

        <SidebarNav collapsed={collapsed} />
      </aside>

      {/* ── Mobile Sheet Sidebar ── */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-60 bg-[#1A1A1A] p-0 border-r border-white/10"
        >
          <div className="h-16 flex items-center px-4 border-b border-white/10">
            <span className="font-serif text-[hsl(var(--gold))] text-lg tracking-wide">
              Linea Admin
            </span>
          </div>
          <SidebarNav onLinkClick={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* ── Top Bar ── */}
      <header
        className={cn(
          "fixed top-0 right-0 z-30 h-16 bg-background border-b border-border flex items-center px-5 gap-3 transition-all duration-200",
          collapsed ? "left-0 lg:left-16" : "left-0 lg:left-60"
        )}
      >
        {/* Mobile hamburger */}
        <button
          className="lg:hidden p-1.5 text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        {/* Page title */}
        <h1 className="font-semibold text-foreground flex-1 text-base">
          {pageTitle}
        </h1>

        {/* Right actions */}
        <button
          className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-muted"
          aria-label="Search"
        >
          <Search size={18} />
        </button>

        <button
          className="p-2 text-muted-foreground hover:text-foreground transition-colors relative rounded-md hover:bg-muted"
          aria-label="Notifications"
        >
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-destructive" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Avatar className="h-8 w-8 cursor-pointer">
              <AvatarFallback
                className="text-xs font-semibold"
                style={{
                  background: "hsl(var(--gold) / 0.15)",
                  color: "hsl(var(--gold))",
                }}
              >
                LA
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem asChild>
              <Link to="/account">My Profile</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/">View Store</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive">
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* ── Content Area ── */}
      <main
        className={cn(
          "min-h-screen pt-16 transition-all duration-200",
          collapsed ? "lg:ml-16" : "lg:ml-60"
        )}
      >
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
