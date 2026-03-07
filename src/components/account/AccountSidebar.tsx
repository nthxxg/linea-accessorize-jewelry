import { Link, useLocation, useNavigate } from "react-router-dom";
import { Home, User, MapPin, Package, Lock, LogOut } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "sonner";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  danger?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard",       href: "/account/dashboard", icon: Home },
  { label: "My Profile",      href: "/account/profile",   icon: User },
  { label: "My Addresses",    href: "/account/addresses", icon: MapPin },
  { label: "My Orders",       href: "/account/orders",    icon: Package },
  { label: "Change Password", href: "/account/change-password",  icon: Lock },
];

export function AccountSidebar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);

  const handleLogout = () => {
    navigate("/");
    const minDelay = new Promise((r) => setTimeout(r, 2000));
    toast.promise(Promise.all([logout(), minDelay]), {
      loading: "Signing out...",
      success: "Signed out successfully",
      error: "Sign out failed. Please try again.",
    });
  };

  return (
    <aside className="w-60 shrink-0 min-h-screen bg-card border-r border-border flex flex-col py-8">
      {/* Brand mark */}
      <div className="px-6 mb-8">
        <Link to="/" className="block mb-4">
          <img 
            src="/LINEA-1.svg" 
            alt="LINEA" 
            className="h-5 w-auto"
          />
        </Link>
        <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground font-sans">
          My Account
        </p>
      </div>

      {/* Nav links */}
      <nav className="flex flex-col gap-0.5 px-3 flex-1">
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const isActive =
            pathname === href ||
            (href === "/account/dashboard" && pathname === "/account") ||
            (href === "/account/orders" && pathname.startsWith("/account/orders/"));
          return (
            <button
              key={href}
              onClick={() => navigate(href)}
              className={cn(
                "flex items-center gap-3 w-full text-left px-3 py-2.5 rounded-lg text-sm font-sans transition-all duration-150",
                "text-muted-foreground hover:text-foreground hover:bg-muted",
                isActive && [
                  "border-l-2 pl-[10px] rounded-l-none",
                  "text-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.08)]",
                  "border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))] hover:bg-[hsl(var(--gold)/0.12)]",
                ]
              )}
            >
              <Icon
                size={16}
                className={cn(
                  "shrink-0",
                  isActive ? "text-[hsl(var(--gold))]" : "text-muted-foreground"
                )}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Sign Out */}
      <div className="px-3 mt-4">
        <Separator className="mb-4" />
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full text-left px-3 py-2.5 rounded-lg text-sm font-sans transition-all duration-150 text-muted-foreground hover:text-destructive hover:bg-destructive/8"
        >
          <LogOut size={16} className="shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
