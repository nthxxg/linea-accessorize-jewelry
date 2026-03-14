import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Search, Package, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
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

function formatCurrency(amount: number) {
  return `$${amount.toFixed(2)}`;
}

function getItemsSummary(items: Order["items"]) {
  if (items.length === 0) return "Không có sản phẩm";
  if (items.length === 1) return items[0].productName;
  return `${items[0].productName} + ${items.length - 1} sản phẩm khác`;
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

// ── OrderSkeleton ────────────────────────────────────────────────────────────

function OrderSkeleton() {
  return (
    <div className="flex items-center justify-between py-4 gap-4">
      <div className="flex flex-col gap-1.5 flex-1">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-3 w-24" />
      </div>
      <div className="flex items-center gap-4">
        <Skeleton className="h-3 w-40 hidden md:block" />
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-8 w-24 rounded-md" />
      </div>
    </div>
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

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab]);

  const allOrders = ordersData?.data ?? [];
  const totalPages = ordersData?.pagination?.totalPages ?? 1;

  // Client-side search filter (backend doesn't support order code search)
  const filteredOrders = searchQuery
    ? allOrders.filter((o) => o.orderCode.toLowerCase().includes(searchQuery.toLowerCase()))
    : allOrders;

  return (
    <div className="px-10 py-10 max-w-4xl">
      {/* ── Header row ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <h1 className="font-serif text-2xl text-foreground">Đơn hàng của tôi</h1>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm theo mã đơn hàng..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
      </div>

      {/* ── Status filter tabs ── */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
        <TabsList className="bg-transparent h-auto p-0 gap-0 flex-wrap">
          {STATUS_TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className={cn(
                "rounded-none border-b-2 border-transparent px-3 py-2 text-sm font-sans text-muted-foreground transition-colors",
                "data-[state=active]:border-[hsl(var(--gold))] data-[state=active]:text-[hsl(var(--gold))] data-[state=active]:shadow-none data-[state=active]:bg-transparent",
              )}
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Separator className="mb-6" />

      {/* ── Loading state ── */}
      {isLoading && (
        <div className="divide-y divide-border">
          {Array.from({ length: 5 }, (_, i) => (
            <OrderSkeleton key={i} />
          ))}
        </div>
      )}

      {/* ── Empty state ── */}
      {!isLoading && filteredOrders.length === 0 && (
        <div className="flex flex-col items-center py-14 gap-4 text-center">
          <div
            className="h-16 w-16 rounded-full flex items-center justify-center"
            style={{ background: "hsl(var(--gold)/0.1)" }}
          >
            <Package size={28} style={{ color: "hsl(var(--gold))" }} />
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
            style={{
              background: "hsl(var(--gold))",
              color: "hsl(var(--gold-foreground))",
            }}
          >
            <Link to="/category/all">Mua sắm ngay</Link>
          </Button>
        </div>
      )}

      {/* ── Orders list ── */}
      {!isLoading && filteredOrders.length > 0 && (
        <>
          {/* Desktop table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-sans text-xs uppercase tracking-wider">Mã đơn</TableHead>
                  <TableHead className="font-sans text-xs uppercase tracking-wider">Ngày</TableHead>
                  <TableHead className="font-sans text-xs uppercase tracking-wider">Sản phẩm</TableHead>
                  <TableHead className="font-sans text-xs uppercase tracking-wider text-right">Tổng</TableHead>
                  <TableHead className="font-sans text-xs uppercase tracking-wider">Trạng thái</TableHead>
                  <TableHead className="font-sans text-xs uppercase tracking-wider text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono font-semibold text-sm">
                      {order.orderCode}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(order.createdAt)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                      {getItemsSummary(order.items)}
                    </TableCell>
                    <TableCell className="text-sm text-right font-medium">
                      {formatCurrency(order.finalAmount)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={order.orderStatus} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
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
                        <Button variant="outline" size="sm" asChild className="text-xs">
                          <Link to={`/account/orders/${order.id}`}>Xem chi tiết</Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {filteredOrders.map((order) => (
              <Card key={order.id} className="rounded-xl">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono font-semibold text-sm">{order.orderCode}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={order.orderStatus} />
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {getItemsSummary(order.items)}
                  </p>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{formatCurrency(order.finalAmount)}</p>
                    <div className="flex gap-2">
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
                      <Button variant="outline" size="sm" asChild className="text-xs">
                        <Link to={`/account/orders/${order.id}`}>Xem chi tiết</Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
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
