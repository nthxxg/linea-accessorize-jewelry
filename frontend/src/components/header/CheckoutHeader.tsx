import { Link, useNavigate } from "react-router-dom";
import ChevronLeft from "lucide-react/dist/esm/icons/chevron-left";
import UserCircle from "lucide-react/dist/esm/icons/user-circle";
import Package from "lucide-react/dist/esm/icons/package";
import LogOut from "lucide-react/dist/esm/icons/log-out";
import { useAuthStore } from "@/stores/authStore";
import { useLogout } from "@/hooks/useLogout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const CheckoutHeader = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const handleLogout = useLogout();

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || "U"
    : "";

  return (
    <header className="w-full bg-background border-b border-muted-foreground/20">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="relative flex items-center justify-between">
          {/* Left side - Continue Shopping */}
          <Link
            to="/"
            className="flex items-center gap-2 text-foreground hover:text-foreground/80 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="text-sm font-light hidden sm:inline">Tiếp tục mua sắm</span>
          </Link>

          {/* Center - Logo - Absolutely positioned to ensure perfect centering */}
          <Link to="/" className="absolute left-1/2 transform -translate-x-1/2">
            <img
              src="/LINEA-1.svg"
              alt="Linea Jewelry Inc"
              className="h-6 w-auto"
            />
          </Link>

          {/* Right side - Support + User avatar */}
          <div className="flex items-center gap-3">
            <span className="text-sm font-light text-foreground">Hỗ trợ</span>

            {isAuthenticated && user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="outline-none">
                    <Avatar className="h-8 w-8 cursor-pointer ring-1 ring-muted-foreground/30 ring-offset-1 ring-offset-background transition-shadow hover:ring-foreground/50">
                      <AvatarImage src={user.avatarUrl ?? undefined} alt={user.firstName} />
                      <AvatarFallback className="text-xs font-semibold bg-foreground/10 text-foreground">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <div className="px-3 py-2 text-sm font-medium text-foreground border-b border-border">
                    Xin chào, {user.firstName}
                  </div>
                  <DropdownMenuItem asChild>
                    <Link to="/tai-khoan" className="flex items-center gap-2">
                      <UserCircle className="h-4 w-4" />
                      Hồ sơ của tôi
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/tai-khoan/don-hang" className="flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      Đơn hàng của tôi
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => { handleLogout(); navigate("/"); }}
                    className="text-destructive focus:text-destructive flex items-center gap-2"
                  >
                    <LogOut className="h-4 w-4" />
                    Đăng xuất
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default CheckoutHeader;
