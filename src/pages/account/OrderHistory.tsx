import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Search, Package, ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn, formatVND } from "@/lib/utils";
import { toast } from "sonner";
import { useMyOrders } from "@/hooks/useAccountQueries";
import type { Order, OrderStatus } from "@/types/api.types";
import { ReorderButton } from "@/components/account/ReorderButton";

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 8;

const STATUS_TABS: { value: string; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "Chờ xử lý" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "PACKAGING", label: "Đang đóng gói" },
  { value: "SHIPPING", label: "Đang giao" },
  { value: "DELIVERED", label: "Đã giao" },
  { value: "CANCELLED", label: "Đã hủy" },
  { value: "RETURNED", label: "Đã đổi trả" },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function parseVariant(json: string | null | undefined): string {
  if (!json) return "";
  try {
    return Object.values(JSON.parse(json) as Record<string, string>).join(" · ");
  } catch {
    return "";
  }
}

// ── StatusBadge ──────────────────────────────────────────────────────────────

const STATUS_MAP: Record<OrderStatus, { label: string; className: string }> = {
  PENDING: {
    label: "Chờ xử lý",
    className: "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50",
  },
  CONFIRMED: {
    label: "Đã xác nhận",
    className: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50",
  },
  PACKAGING: {
    label: "Đang đóng gói",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-50",
  },
  SHIPPING: {
    label: "Đang giao",
    className: "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-50",
  },
  DELIVERED: {
    label: "Đã giao",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50",
  },
  CANCELLED: {
    label: "Đã hủy",
    className: "bg-red-50 text-red-700 border-red-200 hover:bg-red-50",
  },
  RETURN_REQUESTED: {
    label: "Yêu cầu đổi trả",
    className: "bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-50",
  },
  RETURNED: {
    label: "Đã đổi trả",
    className: "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-50",
  },
};

function StatusBadge({ status }: { status: OrderStatus }) {
  const { label, className } = STATUS_MAP[status];
  return (
    <Badge variant="outline" className={cn("text-xs font-medium whitespace-nowrap", className)}>
      {label}
    </Badge>
  );
}

// ── Skeleton ─────────────────────────────────────────────────────────────────

function OrderSkeleton() {
  return (
    <Card className="overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-muted/30 border-b flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-3 w-24 hidden sm:block" />
        </div>
        <Skeleton className="h-5 w-24 rounded-full" />
      </div>
      {/* Items */}
      <div className="px-4 py-4 space-y-3">
        {[0, 1].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="w-16 h-16 rounded shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="h-3.5 w-20 shrink-0" />
          </div>
        ))}
      </div>
      {/* Footer */}
      <div className="px-4 py-3 border-t bg-muted/10 flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-32" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-20 rounded-md" />
          <Skeleton className="h-8 w-28 rounded-md" />
        </div>
      </div>
    </Card>
  );
}

// ── Main component ───────────────────────────────────────────────────────────

export default function OrderHistory() {
  const [activeTab, setActiveTab] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const statusParam = activeTab === "ALL" ? undefined : activeTab;
  const { data: ordersData, isLoading, error } = useMyOrders({
    page: currentPage,
    limit: PAGE_SIZE,
    status: statusParam,
  });

  useEffect(() => {
    if (error) toast.error("Không thể tải đơn hàng");
  }, [error]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab]);

  const allOrders = ordersData?.data ?? [];
  const totalPages = ordersData?.pagination?.totalPages ?? 1;

  const filteredOrders = searchQuery
    ? allOrders.filter((o) => o.orderCode.toLowerCase().includes(searchQuery.toLowerCase()))
    : allOrders;

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 lg:py-10">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <h1 className="font-serif text-2xl text-foreground">Đơn hàng của tôi</h1>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm theo mã đơn hàng..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
      </div>

      {/* ── Status tabs — horizontal scroll on mobile ── */}
      <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 mb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-transparent h-auto p-0 gap-0 flex flex-nowrap w-max border-b border-border">
            {STATUS_TABS.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className={cn(
                  "rounded-none border-b-2 border-transparent px-3 py-2.5 text-sm font-sans text-muted-foreground transition-colors whitespace-nowrap",
                  "data-[state=active]:border-[hsl(var(--primary))] data-[state=active]:text-[hsl(var(--primary))] data-[state=active]:shadow-none data-[state=active]:bg-transparent",
                )}
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* ── Loading ── */}
      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <OrderSkeleton key={i} />
          ))}
        </div>
      )}

      {/* ── Empty state ── */}
      {!isLoading && filteredOrders.length === 0 && (
        <div className="flex flex-col items-center py-16 gap-4 text-center">
          <div
            className="h-16 w-16 rounded-full flex items-center justify-center"
            style={{ background: "hsl(var(--primary)/0.1)" }}
          >
            <Package size={28} style={{ color: "hsl(var(--primary))" }} />
          </div>
          <p className="font-serif text-base text-foreground">Không tìm thấy đơn hàng</p>
          <p className="text-sm text-muted-foreground max-w-xs">
            {searchQuery || activeTab !== "ALL"
              ? "Thử điều chỉnh tìm kiếm hoặc bộ lọc để tìm thấy những gì bạn cần."
              : "Khám phá bộ sưu tập của chúng tôi và đặt đơn hàng đầu tiên."}
          </p>
          <Button
            asChild
            className="mt-2 rounded-full px-8 font-sans text-sm"
            style={{ background: "hsl(var(--primary))", color: "hsl(var(--primary-foreground))" }}
          >
            <Link to="/danh-muc/tat-ca">Mua sắm ngay</Link>
          </Button>
        </div>
      )}

      {/* ── Order cards ── */}
      {!isLoading && filteredOrders.length > 0 && (
        <>
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-8">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Trước
              </Button>
              <span className="text-sm text-muted-foreground">
                Trang {currentPage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                Sau
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── OrderCard ─────────────────────────────────────────────────────────────────

function OrderCard({ order }: { order: Order }) {
  const visibleItems = order.items.slice(0, 2);
  const hiddenCount = order.items.length - visibleItems.length;

  return (
    <Card className="overflow-hidden shadow-sm">
      {/* ── Card header: order meta + status ── */}
      <div className="px-4 py-3 bg-muted/30 border-b flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <span className="font-mono text-xs font-semibold text-foreground whitespace-nowrap">
            #{order.orderCode}
          </span>
          <span className="text-xs text-muted-foreground whitespace-nowrap hidden sm:inline">
            · {formatDate(order.createdAt)}
          </span>
          <span className="text-xs text-muted-foreground whitespace-nowrap sm:hidden">
            {formatDate(order.createdAt)}
          </span>
        </div>
        <StatusBadge status={order.orderStatus} />
      </div>

      {/* ── Card body: product items ── */}
      <CardContent className="px-4 py-4 space-y-3">
        {visibleItems.map((item) => {
          const variant = parseVariant(item.variantAttributes);
          return (
            <div key={item.id} className="flex items-center gap-3">
              <img
                src={item.productImage ?? "/placeholder.svg"}
                alt={item.productName}
                className="w-16 h-16 rounded object-cover bg-muted shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground line-clamp-2 leading-snug">
                  {item.productName}
                </p>
                {variant && (
                  <p className="text-xs text-muted-foreground mt-0.5">{variant}</p>
                )}
                <p className="text-xs text-muted-foreground mt-0.5">x{item.quantity}</p>
              </div>
              <p className="text-sm font-medium text-foreground whitespace-nowrap shrink-0">
                {formatVND(item.totalPrice)}
              </p>
            </div>
          );
        })}
        {hiddenCount > 0 && (
          <p className="text-xs text-muted-foreground pl-1">
            + {hiddenCount} sản phẩm khác
          </p>
        )}
      </CardContent>

      {/* ── Card footer: total + actions ── */}
      <div className="px-4 py-3 border-t bg-muted/10 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          <span className="text-muted-foreground">Tổng cộng: </span>
          <span className="font-semibold" style={{ color: "hsl(var(--primary))" }}>
            {formatVND(order.finalAmount)}
          </span>
        </p>
        <div className="flex items-center gap-2">
          <ReorderButton
            orderId={order.id}
            orderNumber={order.orderCode}
            items={order.items.map((item) => ({
              productId: item.productId,
              productName: item.productName,
              imageUrl: item.productImage ?? "/placeholder.svg",
              quantity: item.quantity,
              price: item.unitPrice,
              maxStock: 5,
            }))}
          />
          <Button variant="outline" size="sm" asChild className="text-xs gap-1">
            <Link to={`/tai-khoan/don-hang/${order.id}`}>
              Xem chi tiết
              <ArrowRight size={11} />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
