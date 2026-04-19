import { Link } from "react-router-dom";
import ShoppingBag from "lucide-react/dist/esm/icons/shopping-bag";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn, formatVND } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";
import { useMyOrders } from "@/hooks/useAccountQueries";
import { toast } from "sonner";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { OrderStatus } from "@/types/api.types";

// ── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(firstName: string, lastName: string) {
  return ((firstName[0] ?? "") + (lastName[0] ?? "")).toUpperCase();
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatMemberSince(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "short",
  });
}

const STATUS_STYLE: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Chờ xử lý", className: "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50" },
  CONFIRMED: { label: "Đã xác nhận", className: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50" },
  PACKAGING: { label: "Đang đóng gói", className: "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-50" },
  SHIPPING: { label: "Đang giao hàng", className: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50" },
  DELIVERED: { label: "Đã giao", className: "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50" },
  CANCELLED: { label: "Đã hủy", className: "bg-red-50 text-red-700 border-red-200 hover:bg-red-50" },
  RETURN_REQUESTED: { label: "Yêu cầu trả hàng", className: "bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-50" },
  RETURNED: { label: "Đã trả hàng", className: "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-50" },
};

function StatusBadge({ status }: { status: OrderStatus }) {
  const style = STATUS_STYLE[status] ?? { label: status, className: "" };
  return (
    <Badge variant="outline" className={cn("text-xs font-medium", style.className)}>
      {style.label}
    </Badge>
  );
}

// ── Order skeleton row ───────────────────────────────────────────────────────
function OrderSkeleton() {
  return (
    <div className="flex items-center justify-between py-4">
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-24" />
      </div>
      <div className="flex items-center gap-4">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-20" />
      </div>
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────
export default function AccountDashboard() {
  const { t } = useTranslation('account');
  const user = useAuthStore((s) => s.user);
  const { data: ordersData, isLoading, error } = useMyOrders({ page: 1, limit: 3 });

  useEffect(() => {
    if (error) toast.error(t("toast.loadOrdersError"));
  }, [error, t]);

  const fullName = user ? `${user.firstName} ${user.lastName}`.trim() : "";
  const orders = ordersData?.data ?? [];
  const totalOrders = ordersData?.pagination?.total ?? 0;

  const goldRing = "ring-2 ring-offset-2 ring-[hsl(var(--primary))]";

  return (
    <div className="px-10 py-10 max-w-4xl">
      {/* ── Welcome header ── */}
      <div className="flex items-center gap-4 mb-10">
        <Avatar className={cn("h-12 w-12", goldRing)}>
          {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt={fullName} />}
          <AvatarFallback
            className="font-serif text-base font-semibold"
            style={{
              background: "hsl(var(--primary)/0.12)",
              color: "hsl(var(--primary))",
            }}
          >
            {user ? getInitials(user.firstName, user.lastName) : ""}
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="font-serif text-2xl text-foreground leading-tight">
            Chào mừng trở lại, {user?.firstName ?? ""}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{user?.email}</p>
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        <Card className="rounded-2xl border-border shadow-sm hover:shadow-md transition-shadow duration-200 cursor-default">
          <CardHeader className="pb-1 pt-5 px-5">
            <CardTitle className="text-xs font-sans font-medium tracking-widest uppercase text-muted-foreground">
              Tổng đơn hàng
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <p className="font-serif text-3xl text-foreground">{totalOrders}</p>
            <p className="text-xs text-muted-foreground mt-1">đơn đã đặt</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border shadow-sm hover:shadow-md transition-shadow duration-200 cursor-default">
          <CardHeader className="pb-1 pt-5 px-5">
            <CardTitle className="text-xs font-sans font-medium tracking-widest uppercase text-muted-foreground">
              Yêu thích
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <p className="font-serif text-3xl text-foreground">0</p>
            <p className="text-xs text-muted-foreground mt-1">sản phẩm đã lưu</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border shadow-sm hover:shadow-md transition-shadow duration-200 cursor-default">
          <CardHeader className="pb-1 pt-5 px-5">
            <CardTitle className="text-xs font-sans font-medium tracking-widest uppercase text-muted-foreground">
              Thành viên từ
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <p className="font-serif text-2xl text-foreground leading-tight">
              {user?.createdAt ? formatMemberSince(user.createdAt) : "—"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">thành viên thân thiết</p>
          </CardContent>
        </Card>
      </div>

      {/* ── Recent Orders ── */}
      <Card className="rounded-2xl border-border shadow-sm">
        <CardHeader className="px-6 pt-6 pb-0">
          <div className="flex items-center justify-between">
            <CardTitle className="font-serif text-lg text-foreground font-normal">
              Đơn hàng gần đây
            </CardTitle>
            {!isLoading && orders.length > 0 && (
              <Link
                to="/tai-khoan/don-hang"
                className="text-xs font-sans text-muted-foreground underline-offset-4 hover:underline hover:text-foreground transition-colors"
              >
                Xem tất cả
              </Link>
            )}
          </div>
          <Separator className="mt-4" />
        </CardHeader>

        <CardContent className="px-6 pb-6">
          {isLoading && (
            <div className="divide-y divide-border">
              {[1, 2, 3].map((i) => (
                <OrderSkeleton key={i} />
              ))}
            </div>
          )}

          {!isLoading && orders.length === 0 && (
            <div className="flex flex-col items-center py-14 gap-4 text-center">
              <div
                className="h-16 w-16 rounded-full flex items-center justify-center"
                style={{ background: "hsl(var(--primary)/0.1)" }}
              >
                <ShoppingBag size={28} style={{ color: "hsl(var(--primary))" }} />
              </div>
              <p className="font-serif text-base text-foreground">Bạn chưa có đơn hàng nào</p>
              <p className="text-sm text-muted-foreground max-w-xs">
                Khám phá các bộ sưu tập được tuyển chọn và đặt đơn hàng đầu tiên.
              </p>
              <Button
                asChild
                className="mt-2 rounded-full px-8 font-sans text-sm"
                style={{
                  background: "hsl(var(--primary))",
                  color: "hsl(var(--primary-foreground))",
                }}
              >
                <Link to="/danh-muc/tat-ca">Mua sắm ngay</Link>
              </Button>
            </div>
          )}

          {!isLoading && orders.length > 0 && (
            <div className="divide-y divide-border">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between py-4 gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-sans font-medium text-foreground truncate">
                      {order.orderCode}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDate(order.createdAt)} &middot; {order.items.length}{" "}
                      {order.items.length === 1 ? "sản phẩm" : "sản phẩm"}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <StatusBadge status={order.orderStatus} />
                    <p className="text-sm font-sans text-foreground text-right whitespace-nowrap">
                      {formatVND(order.finalAmount)}
                    </p>
                    <Link
                      to={`/tai-khoan/don-hang/${order.id}`}
                      className="text-xs font-sans underline-offset-4 hover:underline transition-colors shrink-0"
                      style={{ color: "hsl(var(--primary))" }}
                    >
                      Xem chi tiết
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
