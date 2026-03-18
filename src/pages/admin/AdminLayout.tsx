import { useEffect, useMemo, useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useLogout } from "@/hooks/useLogout";
import { hasPageAccess } from "@/config/permissions";
import { AdminErrorBoundary } from "@/components/admin/AdminErrorBoundary";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
    items: [{ label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" }],
  },
  {
    label: "CATALOG",
    items: [
      { label: "Products", icon: Package, href: "/dashboard/products" },
      { label: "Categories", icon: Tag, href: "/dashboard/categories" },
      { label: "Brands", icon: Bookmark, href: "/dashboard/brands" },
    ],
  },
  {
    label: "COMMERCE",
    items: [
      { label: "Orders",    icon: ShoppingBag, href: "/dashboard/orders" },
      { label: "Customers", icon: Users,       href: "/dashboard/customers" },
      { label: "Vouchers",  icon: Ticket,      href: "/dashboard/vouchers" },
      { label: "Marketing", icon: Megaphone,   href: "/dashboard/marketing" },
    ],
  },
  {
    label: "OPERATIONS",
    items: [
      { label: "Inventory", icon: Warehouse, href: "/dashboard/inventory" },
      { label: "Suppliers", icon: Truck, href: "/dashboard/suppliers" },
      { label: "Staff", icon: UserCog, href: "/dashboard/staff" },
    ],
  },
  {
    label: "ANALYTICS",
    items: [{ label: "Reports", icon: BarChart2, href: "/dashboard/reports" }],
  },
  {
    label: "SETTINGS",
    items: [
      { label: "System Settings", icon: Settings, href: "/dashboard/settings" },
      { label: "Content",         icon: FileText,  href: "/dashboard/content" },
      { label: "Audit Logs",      icon: Shield,    href: "/dashboard/audit-logs" },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/products": "Products",
  "/dashboard/categories": "Categories",
  "/dashboard/brands": "Brands",
  "/dashboard/orders": "Orders",
  "/dashboard/customers": "Customers",
  "/dashboard/vouchers": "Vouchers",
  "/dashboard/inventory": "Inventory",
  "/dashboard/suppliers": "Suppliers",
  "/dashboard/staff": "Staff",
  "/dashboard/reports": "Reports",
  "/dashboard/settings": "System Settings",
  "/dashboard/content": "Content",
  "/dashboard/marketing": "Marketing",
  "/dashboard/audit-logs": "Audit Logs",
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
  const role = useAuthStore((s) => s.user?.role);

  // Filter nav sections by role — remove items the user can't access,
  // then remove sections that become empty.
  const filteredSections = useMemo(() => {
    if (!role) return [];
    return NAV_SECTIONS
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => hasPageAccess(item.href, role)),
      }))
      .filter((section) => section.items.length > 0);
  }, [role]);

  return (
    <nav className="flex-1 overflow-y-auto py-4">
      {filteredSections.map((section) => (
        <div key={section.label} className="mb-5">
          {!collapsed && (
            <p className="px-4 text-[10px] tracking-widest uppercase text-white/30 mb-1">
              {section.label}
            </p>
          )}
          {section.items.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
            const Icon = item.icon;

            const linkEl = (
              <Link
                to={item.href}
                onClick={onLinkClick}
                className={cn(
                  "flex items-center gap-3 py-2.5 text-sm transition-colors relative rounded-lg",
                  collapsed ? "justify-center px-0" : "px-4 mx-2",
                  isActive
                    ? "text-white bg-[#635bff]"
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
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const initials = user
    ? ((user.firstName?.[0] ?? "") + (user.lastName?.[0] ?? "")).toUpperCase()
    : "?";
  const handleLogout = useLogout();
  const pageTitle = PAGE_TITLES[pathname] ?? "Admin";

  // Redirect if current URL is not accessible for the user's role
  useEffect(() => {
    if (role && !hasPageAccess(pathname, role)) {
      navigate("/dashboard", { replace: true });
    }
  }, [pathname, role, navigate]);

  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      {/* ── Desktop Sidebar ── */}
      <aside
        className={cn(
          "hidden lg:flex fixed inset-y-0 left-0 z-40 flex-col bg-[#121621] transition-all duration-200",
          collapsed ? "w-16" : "w-60"
        )}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10 shrink-0">
          {collapsed ? (
            <Link to="/" className="mx-auto">
              <img src="/LINEA-1.svg" alt="Linea" className="h-6 w-6 invert brightness-0" />
            </Link>
          ) : (
            <>
              <Link to="/" className="flex items-center gap-2">
                <img src="/LINEA-1.svg" alt="Linea" className="h-6 w-6 invert brightness-0" />
                <span className="text-white text-xl font-bold tracking-widest">LINEA</span>
              </Link>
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
          className="w-60 bg-[#121621] p-0 border-r border-white/10"
        >
          <div className="h-16 flex items-center px-4 border-b border-white/10">
            <Link to="/" className="flex items-center gap-2">
              <img src="/LINEA-1.svg" alt="Linea" className="h-6 w-6 invert brightness-0" />
              <span className="text-white text-xl font-bold tracking-widest">LINEA</span>
            </Link>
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

        {role && (
          <span
            className={cn(
              "text-[10px] font-bold px-1.5 py-0.5 rounded uppercase hidden sm:inline",
              role === "ADMIN"
                ? "bg-[hsl(var(--brand)/0.15)] text-[hsl(var(--brand))]"
                : "bg-blue-100 text-blue-600"
            )}
          >
            {role}
          </span>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Avatar className="h-8 w-8 cursor-pointer ring-2 ring-[hsl(var(--brand)/0.4)] ring-offset-1 ring-offset-background transition-shadow hover:ring-[hsl(var(--brand)/0.7)]">
              <AvatarImage src={user?.avatarUrl ?? undefined} alt={user?.firstName} />
              <AvatarFallback
                className="text-xs font-semibold"
                style={{
                  background: "hsl(var(--brand) / 0.15)",
                  color: "hsl(var(--brand))",
                }}
              >
                {initials}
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
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive focus:text-destructive"
            >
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
          <AdminErrorBoundary>
            <Outlet />
          </AdminErrorBoundary>
        </div>
      </main>
    </div>
  );
}
