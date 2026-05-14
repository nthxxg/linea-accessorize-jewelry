import { useEffect, useMemo, useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/authStore";
import { useLogout } from "@/hooks/useLogout";
import { hasPageAccess } from "@/config/permissions";
import { AdminErrorBoundary } from "@/components/admin/AdminErrorBoundary";
import {
  LayoutDashboard,
  Package,
  Tag,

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
  ShieldCheck,
  Gem,
  Ruler,
  ChevronLeft,
  ChevronRight,
  Menu,
  Search,
  Bell,
  Megaphone,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import NotificationDropdown from "@/components/admin/NotificationDropdown";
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

// ─── Sidebar nav list (shared between desktop & mobile sheet) ─────────────────

function SidebarNav({
  collapsed = false,
  onLinkClick,
  navSections,
}: {
  collapsed?: boolean;
  onLinkClick?: () => void;
  navSections: NavSection[];
}) {
  const { pathname } = useLocation();
  const role = useAuthStore((s) => s.user?.role);

  // Filter nav sections by role — remove items the user can't access,
  // then remove sections that become empty.
  const filteredSections = useMemo(() => {
    if (!role) return [];
    return navSections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => hasPageAccess(item.href, role)),
      }))
      .filter((section) => section.items.length > 0);
  }, [role, navSections]);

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
              (item.href !== "/quan-tri" && pathname.startsWith(item.href + "/"));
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
  const { t } = useTranslation("admin");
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

  const NAV_SECTIONS: NavSection[] = [
    {
      label: t("layout.sections.overview"),
      items: [{ label: t("layout.nav.dashboard"), icon: LayoutDashboard, href: "/quan-tri" }],
    },
    {
      label: t("layout.sections.catalog"),
      items: [
        { label: t("layout.nav.products"), icon: Package, href: "/quan-tri/san-pham" },
        { label: t("layout.nav.categories"), icon: Tag, href: "/quan-tri/danh-muc" },
      ],
    },
    {
      label: t("layout.sections.commerce"),
      items: [
        { label: t("layout.nav.orders"),    icon: ShoppingBag, href: "/quan-tri/don-hang" },
        { label: t("layout.nav.returnRequests"), icon: Undo2,  href: "/quan-tri/doi-tra" },
        { label: t("layout.nav.customers"), icon: Users,       href: "/quan-tri/khach-hang" },
        { label: t("layout.nav.vouchers"),  icon: Ticket,      href: "/quan-tri/khuyen-mai" },
        { label: t("layout.nav.marketing"), icon: Megaphone,   href: "/quan-tri/tiep-thi" },
      ],
    },
    {
      label: t("layout.sections.operations"),
      items: [
        { label: t("layout.nav.inventory"),  icon: Warehouse, href: "/quan-tri/kho-hang" },
        { label: t("layout.nav.suppliers"),  icon: Truck,     href: "/quan-tri/nha-cung-cap" },
        { label: t("layout.nav.staff"),      icon: UserCog,   href: "/quan-tri/nhan-vien" },
      ],
    },
    {
      label: t("layout.sections.analytics"),
      items: [{ label: t("layout.nav.reports"), icon: BarChart2, href: "/quan-tri/bao-cao" }],
    },
    {
      label: t("layout.sections.settings"),
      items: [
        { label: t("layout.nav.systemSettings"), icon: Settings, href: "/quan-tri/cai-dat" },
        { label: t("layout.nav.content"),         icon: FileText,  href: "/quan-tri/noi-dung" },
        { label: t("layout.nav.auditLogs"),       icon: Shield,       href: "/quan-tri/nhat-ky" },
        { label: t("layout.nav.vnpayLogs"),       icon: ShieldCheck,  href: "/quan-tri/nhat-ky-vnpay" },
      ],
    },
  ];

  const PAGE_TITLES: Record<string, string> = {
    "/quan-tri":              t("layout.nav.dashboard"),
    "/quan-tri/san-pham":           t("layout.nav.products"),
    "/quan-tri/san-pham/them-moi":  t("products.dialog.addTitle"),
    "/quan-tri/danh-muc":           t("layout.nav.categories"),
    "/quan-tri/don-hang":     t("layout.nav.orders"),
    "/quan-tri/doi-tra":      t("layout.nav.returnRequests"),
    "/quan-tri/khach-hang":   t("layout.nav.customers"),
    "/quan-tri/khuyen-mai":   t("layout.nav.vouchers"),
    "/quan-tri/kho-hang":     t("layout.nav.inventory"),
    "/quan-tri/nha-cung-cap": t("layout.nav.suppliers"),
    "/quan-tri/nhan-vien":    t("layout.nav.staff"),
    "/quan-tri/bao-cao":      t("layout.nav.reports"),
    "/quan-tri/cai-dat":      t("layout.nav.systemSettings"),
    "/quan-tri/noi-dung":     t("layout.nav.content"),
    "/quan-tri/tiep-thi":     t("layout.nav.marketing"),
    "/quan-tri/nhat-ky":      t("layout.nav.auditLogs"),
    "/quan-tri/nhat-ky-vnpay": t("layout.nav.vnpayLogs"),
  };

  const pageTitle =
    PAGE_TITLES[pathname] ??
    (pathname.startsWith("/quan-tri/khach-hang/")
      ? t("customers.detail.pageTitle")
      : "Quản trị");

  // Redirect if current URL is not accessible for the user's role
  useEffect(() => {
    if (role && !hasPageAccess(pathname, role)) {
      navigate("/quan-tri", { replace: true });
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
                aria-label={t("layout.aria.collapse")}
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
            aria-label={t("layout.aria.expand")}
          >
            <ChevronRight size={16} />
          </button>
        )}

        <SidebarNav collapsed={collapsed} navSections={NAV_SECTIONS} />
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
          <SidebarNav onLinkClick={() => setMobileOpen(false)} navSections={NAV_SECTIONS} />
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
          aria-label={t("layout.aria.openMenu")}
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
          aria-label={t("layout.aria.search")}
        >
          <Search size={18} />
        </button>

        <NotificationDropdown />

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
              <Link to="/tai-khoan">{t("layout.userMenu.myProfile")}</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/">{t("layout.userMenu.viewStore")}</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive focus:text-destructive"
            >
              {t("layout.userMenu.logout")}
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
