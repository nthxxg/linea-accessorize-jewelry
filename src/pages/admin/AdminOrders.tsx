import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import {
  Search,
  Download,
  X,
  CalendarIcon,
} from "lucide-react";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { PrintDocuments } from "@/components/admin/PrintDocuments";
import type { PrintableOrder } from "@/components/admin/PrintDocuments";
import { RefundDialog } from "@/components/admin/RefundDialog";
import type { RefundData } from "@/components/admin/RefundDialog";
import { cn, formatVND } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAdminOrders } from "@/hooks/useAdminQueries";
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

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", { month: "short", day: "numeric", year: "numeric" });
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

  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabStatus>("all");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [page, setPage] = useState(1);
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

  // Backward-compat: old notifications and links used ?order=:id query param
  // to open an embedded detail sheet. Redirect to the dedicated detail page.
  const [searchParams] = useSearchParams();
  const highlightOrderId = searchParams.get('order');

  useEffect(() => {
    if (highlightOrderId) {
      navigate(`/quan-tri/don-hang/${highlightOrderId}`, { replace: true });
    }
  }, [highlightOrderId, navigate]);

  const orders = response?.data ?? [];
  const pagination = response?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const totalCount = pagination?.total ?? 0;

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
                           onClick={() => navigate(`/quan-tri/don-hang/${order.id}`)}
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
          <AdminPagination
            page={page}
            totalPages={totalPages}
            totalCount={totalCount}
            pageSize={PER_PAGE}
            onPageChange={setPage}
          />
        </div>
      )}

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
