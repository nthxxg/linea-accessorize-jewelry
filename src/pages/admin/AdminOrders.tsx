import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { usePermission } from "@/hooks/usePermission";
import { format } from "date-fns";
import {
  Search,
  Download,
  X,
  ChevronLeft,
  ChevronRight,
  CalendarIcon,
} from "lucide-react";
import { PrintDocuments } from "@/components/admin/PrintDocuments";
import type { PrintableOrder } from "@/components/admin/PrintDocuments";
import { RefundDialog } from "@/components/admin/RefundDialog";
import type { RefundData } from "@/components/admin/RefundDialog";
import { cn, formatVND } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import { useSearchParams } from "react-router-dom";
import { useAdminOrders, useAdminOrder, useUpdateOrderStatus } from "@/hooks/useAdminQueries";
import type { Order, OrderStatus as ApiOrderStatus, PaymentMethod as ApiPaymentMethod } from "@/types/api.types";

// ─── Types ────────────────────────────────────────────────────────────────────

type TabStatus =
  | "all"
  | "PENDING"
  | "CONFIRMED"
  | "PACKAGING"
  | "SHIPPING"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURN_REQUESTED"
  | "RETURNED";

// ─── Config ───────────────────────────────────────────────────────────────────

const STATUS_BADGE: Record<ApiOrderStatus, string> = {
  PENDING:          "bg-yellow-100 text-yellow-700 border-yellow-200",
  CONFIRMED:        "bg-blue-100 text-blue-700 border-blue-200",
  PACKAGING:        "bg-indigo-100 text-indigo-700 border-indigo-200",
  SHIPPING:         "bg-purple-100 text-purple-700 border-purple-200",
  DELIVERED:        "bg-green-100 text-green-700 border-green-200",
  CANCELLED:        "bg-red-100 text-red-600 border-red-200",
  RETURN_REQUESTED: "bg-orange-100 text-orange-700 border-orange-200",
  RETURNED:         "bg-gray-100 text-gray-600 border-gray-200",
};

const PAYMENT_CONFIG: Record<ApiPaymentMethod, string> = {
  COD:           "bg-gray-100 text-gray-600 border-gray-200",
  VNPAY:         "bg-sky-100 text-sky-700 border-sky-200",
  BANK_TRANSFER: "bg-violet-100 text-violet-700 border-violet-200",
};

const NEXT_STATES: Record<ApiOrderStatus, ApiOrderStatus[]> = {
  PENDING:          ["CONFIRMED", "CANCELLED"],
  CONFIRMED:        ["PACKAGING", "CANCELLED"],
  PACKAGING:        ["SHIPPING", "CANCELLED"],
  SHIPPING:         ["DELIVERED"],
  DELIVERED:        ["RETURN_REQUESTED"],
  CANCELLED:        [],
  RETURN_REQUESTED: ["RETURNED"],
  RETURNED:         [],
};


function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", { month: "short", day: "numeric", year: "numeric" });
}

// ─── Order Detail Sheet ───────────────────────────────────────────────────────

function OrderDetailSheet({
  order,
  onClose,
  onStatusUpdate,
  isUpdating,
}: {
  order: Order | null;
  onClose: () => void;
  onStatusUpdate: (id: string, newStatus: ApiOrderStatus) => void;
  isUpdating: boolean;
}) {
  const { t } = useTranslation("admin");
  const [nextStatus, setNextStatus] = useState<ApiOrderStatus | "">("");
  const { can } = usePermission();

  if (!order) return null;

  const nextStates = NEXT_STATES[order.orderStatus].filter(
    (s) => s !== "CANCELLED" || can("order:force-cancel"),
  );

  const subtotal = order.totalAmount;

  const handleUpdate = () => {
    if (!nextStatus) return;
    onStatusUpdate(order.id, nextStatus as ApiOrderStatus);
    setNextStatus("");
  };

  return (
    <Sheet open={!!order} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[540px] p-0 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <SheetHeader className="px-5 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <SheetTitle className="font-mono text-sm font-semibold truncate">
              {order.orderCode}
            </SheetTitle>
            <span
              className={cn(
                "inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border shrink-0",
                STATUS_BADGE[order.orderStatus]
              )}
            >
              {t(`orderStatus.${order.orderStatus}`)}
            </span>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto">
          <div className="p-5 space-y-5">
            {/* 1. Customer info */}
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                {t("orders.detail.customer")}
              </h4>
              <div className="space-y-1 text-sm">
                <p className="font-medium text-foreground">{order.recipientName}</p>
                <p className="text-muted-foreground">{order.recipientPhone}</p>
              </div>
            </section>
            <Separator />

            {/* 2. Shipping address */}
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                {t("orders.detail.shippingAddress")}
              </h4>
              <p className="text-sm text-foreground leading-relaxed">
                {[order.shippingAddress, order.shippingWard, order.shippingDistrict, order.shippingProvince]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </section>
            <Separator />

            {/* 3. Items */}
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                {t("orders.detail.products", { count: order.items.length })}
              </h4>
              <div className="space-y-3">
                {order.items.map((item) => {
                  let attrs: Record<string, string> | null = null;
                  try { if (item.variantAttributes) attrs = JSON.parse(item.variantAttributes); } catch {}
                  return (
                    <div key={item.id} className="flex items-center gap-3">
                      <img
                        src={item.productImage || "/placeholder.svg"}
                        alt={item.productName}
                        className="w-12 h-12 rounded-lg object-cover bg-muted shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{item.productName}</p>
                        {attrs && Object.keys(attrs).length > 0 && (
                          <p className="text-xs text-muted-foreground truncate">
                            {Object.entries(attrs).map(([k, v]) => `${k}: ${v}`).join(" · ")}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">{t("orders.detail.qty")} {item.quantity}</p>
                      </div>
                      <p className="text-sm font-medium text-foreground shrink-0">{formatVND(item.totalPrice)}</p>
                    </div>
                  );
                })}
              </div>
            </section>
            <Separator />

            {/* 4. Price breakdown */}
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                {t("orders.detail.pricing")}
              </h4>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t("orders.detail.subtotal")}</span>
                  <span className="text-foreground">{formatVND(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t("orders.detail.shippingFee")}</span>
                  <span className="text-foreground">{order.shippingFee === 0 ? t("orders.detail.free") : formatVND(order.shippingFee)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t("orders.detail.discount")}</span>
                    <span className="text-green-600">{`\u2212 ${formatVND(order.discountAmount)}`}</span>
                  </div>
                )}
                <Separator className="my-2" />
                <div className="flex justify-between font-semibold">
                  <span className="text-foreground">{t("orders.detail.total")}</span>
                  <span className="text-foreground">{formatVND(order.finalAmount)}</span>
                </div>
              </div>
            </section>
            <Separator />

            {/* 5. Payment */}
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                {t("orders.detail.paymentMethod")}
              </h4>
              <span className={cn("inline-block px-2.5 py-1 rounded-full text-xs font-medium border", PAYMENT_CONFIG[order.paymentMethod])}>
                {order.paymentMethod === "COD" ? t("orders.detail.cod") : order.paymentMethod === "BANK_TRANSFER" ? t("orders.detail.bankTransfer") : order.paymentMethod}
              </span>
            </section>
            <Separator />

            {/* 6. Notes */}
            {(order.notes || order.internalNotes || order.trackingNumber) && (
              <>
                <section>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                    {t("orders.detail.notes")}
                  </h4>
                  <div className="space-y-2 text-sm">
                    {order.trackingNumber && (
                      <div>
                        <p className="text-xs text-muted-foreground">{t("orders.detail.trackingCode")}</p>
                        <p className="font-mono text-foreground">{order.trackingNumber}</p>
                      </div>
                    )}
                    {order.notes && (
                      <div>
                        <p className="text-xs text-muted-foreground">{t("orders.detail.customerNote")}</p>
                        <p className="text-foreground">{order.notes}</p>
                      </div>
                    )}
                    {order.internalNotes && (
                      <div>
                        <p className="text-xs text-muted-foreground">{t("orders.detail.staffNote")}</p>
                        <p className="text-foreground">{order.internalNotes}</p>
                      </div>
                    )}
                  </div>
                </section>
                <Separator />
              </>
            )}

            {/* 7. Status update */}
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                {t("orders.detail.updateStatus")}
              </h4>
              <div className="mb-3">
                <p className="text-xs text-muted-foreground mb-1">{t("orders.detail.currentStatus")}</p>
                <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border", STATUS_BADGE[order.orderStatus])}>
                  {t(`orderStatus.${order.orderStatus}`)}
                </span>
              </div>
              {nextStates.length > 0 ? (
                <div className="flex gap-2">
                  <Select value={nextStatus} onValueChange={(v) => setNextStatus(v as ApiOrderStatus)}>
                    <SelectTrigger className="rounded-none h-9 flex-1 text-sm">
                      <SelectValue placeholder={t("orders.detail.selectStatus")} />
                    </SelectTrigger>
                    <SelectContent>
                      {nextStates.map((s) => (
                        <SelectItem key={s} value={s}>{t(`orderStatus.${s}`)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    onClick={handleUpdate}
                    disabled={!nextStatus || isUpdating}
                    className="rounded-none h-9 px-4 font-light shrink-0"
                    style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
                  >
                    {isUpdating ? t("orders.detail.updating") : t("orders.detail.update")}
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">{t("orders.detail.noNextStatus")}</p>
              )}
            </section>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────

function OrderTableSkeleton() {
  return (
    <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border">
            <tr className="text-left">
              <th className="px-5 py-3.5 text-xs font-medium text-muted-foreground">—</th>
              <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground">—</th>
              <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground hidden md:table-cell">—</th>
              <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground hidden lg:table-cell">—</th>
              <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground text-right">—</th>
              <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground hidden xl:table-cell">—</th>
              <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground">—</th>
              <th className="px-5 py-3.5 text-xs font-medium text-muted-foreground text-right">—</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {Array.from({ length: 8 }).map((_, i) => (
              <tr key={i}>
                <td className="px-5 py-3"><Skeleton className="h-4 w-24" /></td>
                <td className="px-4 py-3">
                  <Skeleton className="h-4 w-32 mb-1" />
                  <Skeleton className="h-3 w-40" />
                </td>
                <td className="px-4 py-3 hidden md:table-cell"><Skeleton className="h-4 w-24" /></td>
                <td className="px-4 py-3 hidden lg:table-cell"><Skeleton className="h-8 w-20" /></td>
                <td className="px-4 py-3 text-right"><Skeleton className="h-4 w-24 ml-auto" /></td>
                <td className="px-4 py-3 hidden xl:table-cell"><Skeleton className="h-5 w-16" /></td>
                <td className="px-4 py-3"><Skeleton className="h-5 w-20" /></td>
                <td className="px-5 py-3 text-right"><Skeleton className="h-7 w-12 ml-auto" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

const PER_PAGE = 15;

export default function AdminOrders() {
  const { t } = useTranslation("admin");

  const TABS: { value: TabStatus; label: string }[] = [
    { value: "all",              label: t("orderStatus.all") || "Tất cả" },
    { value: "PENDING",          label: t("orderStatus.PENDING") },
    { value: "CONFIRMED",        label: t("orderStatus.CONFIRMED") },
    { value: "PACKAGING",        label: t("orderStatus.PACKAGING") },
    { value: "SHIPPING",         label: t("orderStatus.SHIPPING") },
    { value: "DELIVERED",        label: t("orderStatus.DELIVERED") },
    { value: "CANCELLED",        label: t("orderStatus.CANCELLED") },
    { value: "RETURN_REQUESTED", label: t("orderStatus.RETURN_REQUESTED") },
    { value: "RETURNED",         label: t("orderStatus.RETURNED") },
  ];

  const [activeTab, setActiveTab] = useState<TabStatus>("all");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [refundOrder, setRefundOrder] = useState<Order | null>(null);

  const queryParams = useMemo(() => ({
    page,
    limit: PER_PAGE,
    ...(activeTab !== "all" && { status: activeTab }),
    ...(search.trim() && { search: search.trim() }),
    ...(dateFrom && { dateFrom: format(dateFrom, "yyyy-MM-dd") }),
    ...(dateTo && { dateTo: format(dateTo, "yyyy-MM-dd") }),
  }), [page, activeTab, search, dateFrom, dateTo]);

  const { data: response, isLoading } = useAdminOrders(queryParams);
  const updateStatusMutation = useUpdateOrderStatus();

  // Auto-open order detail when navigated from notification (?order=id)
  const [searchParams, setSearchParams] = useSearchParams();
  const highlightOrderId = searchParams.get('order');
  const { data: highlightedOrder } = useAdminOrder(highlightOrderId ?? undefined);

  useEffect(() => {
    if (highlightedOrder && !selectedOrder) {
      setSelectedOrder(highlightedOrder);
      // Clean up the query param after opening
      searchParams.delete('order');
      setSearchParams(searchParams, { replace: true });
    }
  }, [highlightedOrder]);

  const orders = response?.data ?? [];
  const pagination = response?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const totalCount = pagination?.total ?? 0;

  const handleStatusUpdate = (id: string, newStatus: ApiOrderStatus) => {
    updateStatusMutation.mutate({ id, status: newStatus }, {
      onSuccess: () => {
        if (selectedOrder?.id === id) {
          setSelectedOrder(null);
        }
      },
    });
  };

  const handleTabChange = (tab: TabStatus) => {
    setActiveTab(tab);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* ── Status Tabs ── */}
      <div className="flex gap-0 border-b border-border overflow-x-auto">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => handleTabChange(tab.value)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2.5 text-sm whitespace-nowrap border-b-2 transition-colors shrink-0",
                isActive
                  ? "border-[hsl(var(--brand))] text-foreground font-medium"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── Toolbar ── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={t("orders.searchPlaceholder")}
            className="pl-8 h-9 rounded-none text-sm"
          />
        </div>

        {/* Date from */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("h-9 rounded-none text-sm gap-2 w-36", !dateFrom && "text-muted-foreground")}>
              <CalendarIcon size={14} />
              {dateFrom ? format(dateFrom, "dd/MM/yyyy") : t("orders.fromDate")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateFrom} onSelect={(d) => { setDateFrom(d); setPage(1); }} initialFocus className="p-3 pointer-events-auto" />
          </PopoverContent>
        </Popover>

        {/* Date to */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("h-9 rounded-none text-sm gap-2 w-36", !dateTo && "text-muted-foreground")}>
              <CalendarIcon size={14} />
              {dateTo ? format(dateTo, "dd/MM/yyyy") : t("orders.toDate")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateTo} onSelect={(d) => { setDateTo(d); setPage(1); }} initialFocus className="p-3 pointer-events-auto" />
          </PopoverContent>
        </Popover>

        {(dateFrom || dateTo) && (
          <button
            onClick={() => { setDateFrom(undefined); setDateTo(undefined); setPage(1); }}
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
          >
            <X size={12} /> {t("orders.clearDate")}
          </button>
        )}

        <Button variant="ghost" className="h-9 rounded-none text-sm gap-2 ml-auto border border-border">
          <Download size={14} /> {t("orders.exportCsv")}
        </Button>
      </div>

      {/* ── Table ── */}
      {isLoading ? (
        <OrderTableSkeleton />
      ) : (
        <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border">
                <tr className="text-left">
                  <th className="px-5 py-3.5 text-xs font-medium text-muted-foreground">{t("orders.colCode")}</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground">{t("orders.colCustomer")}</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground hidden md:table-cell">{t("orders.colDate")}</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground hidden lg:table-cell">{t("orders.colProducts")}</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground text-right">{t("orders.colTotal")}</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground hidden xl:table-cell">{t("orders.colPayment")}</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground">{t("orders.colStatus")}</th>
                  <th className="px-5 py-3.5 text-xs font-medium text-muted-foreground text-right">{t("orders.colActions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-muted-foreground text-sm">
                      {t("orders.empty")}
                    </td>
                  </tr>
                ) : orders.map((order) => (
                  <tr key={order.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3">
                      <span className="font-mono text-xs font-semibold text-foreground">{order.orderCode}</span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-foreground">{order.recipientName}</p>
                      <p className="text-xs text-muted-foreground">{order.recipientPhone}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground hidden md:table-cell whitespace-nowrap">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <div className="flex items-center gap-2">
                        {order.items[0]?.productImage && (
                          <img src={order.items[0].productImage} alt="" className="w-8 h-8 rounded object-cover bg-muted" />
                        )}
                        <span className="text-xs text-muted-foreground">{t("orders.itemCount", { count: order.items.length })}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-medium text-foreground whitespace-nowrap">
                      {formatVND(order.finalAmount)}
                    </td>
                    <td className="px-4 py-3 hidden xl:table-cell">
                      <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border", PAYMENT_CONFIG[order.paymentMethod])}>
                        {order.paymentMethod === "COD" ? t("orders.detail.cod") : order.paymentMethod === "BANK_TRANSFER" ? t("orders.detail.bankTransfer") : order.paymentMethod}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border whitespace-nowrap", STATUS_BADGE[order.orderStatus])}>
                        {t(`orderStatus.${order.orderStatus}`)}
                      </span>
                    </td>
                     <td className="px-5 py-3 text-right">
                       <div className="flex items-center justify-end gap-1.5">
                         <Button
                           variant="outline"
                           size="sm"
                           onClick={() => setSelectedOrder(order)}
                           className="h-7 px-3 rounded-none text-xs"
                         >
                           {t("orders.viewAction")}
                         </Button>
                         {(order.orderStatus === "DELIVERED" || order.orderStatus === "RETURNED") && (
                           <Button
                             variant="outline"
                             size="sm"
                             onClick={() => setRefundOrder(order)}
                             className="h-7 px-3 rounded-none text-xs text-amber-700 border-amber-300 hover:bg-amber-50 hover:text-amber-800"
                           >
                             {t("orders.refundAction")}
                           </Button>
                         )}
                         <PrintDocuments
                          order={{
                            id: order.id,
                            orderNumber: order.orderCode,
                            orderedAt: order.createdAt,
                            customer: {
                              fullName: order.recipientName,
                              email: "",
                              phone: order.recipientPhone,
                              address: [order.shippingAddress, order.shippingWard, order.shippingDistrict, order.shippingProvince].filter(Boolean).join(', '),
                            },
                            items: order.items.map((i) => ({
                              productName: i.productName,
                              variant: "",
                              quantity: i.quantity,
                              unitPrice: i.unitPrice,
                              subtotal: i.totalPrice,
                            })),
                            subtotal: order.totalAmount,
                            shippingFee: order.shippingFee,
                            discount: order.discountAmount,
                            total: order.finalAmount,
                            paymentMethod: order.paymentMethod as PrintableOrder["paymentMethod"],
                            paymentStatus:
                              order.paymentStatus === "PAID"
                                ? "paid"
                                : order.paymentStatus === "REFUNDED"
                                ? "refunded"
                                : "pending",
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-border">
              <p className="text-xs text-muted-foreground">
                {t("orders.pagination", { start: (page - 1) * PER_PAGE + 1, end: Math.min(page * PER_PAGE, totalCount), total: totalCount })}
              </p>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="h-7 w-7 p-0 rounded-none">
                  <ChevronLeft size={13} />
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <Button
                    key={p}
                    variant={p === page ? "default" : "outline"}
                    size="sm"
                    onClick={() => setPage(p)}
                    className={cn("h-7 w-7 p-0 rounded-none text-xs", p === page && "bg-foreground text-background")}
                  >
                    {p}
                  </Button>
                ))}
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="h-7 w-7 p-0 rounded-none">
                  <ChevronRight size={13} />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Detail Sheet ── */}
      <OrderDetailSheet
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onStatusUpdate={handleStatusUpdate}
        isUpdating={updateStatusMutation.isPending}
      />

      {/* ── Refund Dialog ── */}
      {refundOrder && (
        <RefundDialog
          open={!!refundOrder}
          onOpenChange={(o) => { if (!o) setRefundOrder(null); }}
          order={{
            id: refundOrder.id,
            orderCode: refundOrder.orderCode,
            finalAmount: refundOrder.finalAmount,
            paymentMethod: refundOrder.paymentMethod,
            items: refundOrder.items.map((i) => ({
              id: i.id,
              productName: i.productName,
              quantity: i.quantity,
              totalPrice: i.totalPrice,
            })),
          }}
          onConfirm={(data: RefundData) => {
            console.log("Refund confirmed from AdminOrders:", data);
            setRefundOrder(null);
          }}
        />
      )}
    </div>
  );
}
