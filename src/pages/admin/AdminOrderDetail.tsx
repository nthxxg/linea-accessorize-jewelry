import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams, Link } from "react-router-dom";
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down";
import ChevronUp from "lucide-react/dist/esm/icons/chevron-up";
import { toast } from "sonner";
import { usePermission } from "@/hooks/usePermission";
import {
  useAdminOrder,
  useUpdateOrderStatus,
  useCancelOrder,
  useConfirmRefund,
} from "@/hooks/useAdminQueries";
import { OrderStatusTimeline } from "@/components/OrderStatusTimeline";
import { RefundDialog } from "@/components/admin/RefundDialog";
import type { RefundData } from "@/components/admin/RefundDialog";
import { PrintDocuments } from "@/components/admin/PrintDocuments";
import type { PrintableOrder } from "@/components/admin/PrintDocuments";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, formatVND } from "@/lib/utils";
import { getErrorMessage } from "@/services/apiClient";
import type {
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  OrderStatusHistoryItem,
} from "@/types/api.types";

// ─── Config (mirrors AdminOrders.tsx) ─────────────────────────────────────────

const STATUS_BADGE: Record<OrderStatus, string> = {
  PENDING: "bg-yellow-100 text-yellow-700 border-yellow-200",
  CONFIRMED: "bg-blue-100 text-blue-700 border-blue-200",
  PACKAGING: "bg-indigo-100 text-indigo-700 border-indigo-200",
  SHIPPING: "bg-purple-100 text-purple-700 border-purple-200",
  DELIVERED: "bg-green-100 text-green-700 border-green-200",
  CANCELLED: "bg-red-100 text-red-600 border-red-200",
  RETURN_REQUESTED: "bg-orange-100 text-orange-700 border-orange-200",
  RETURNED: "bg-gray-100 text-gray-600 border-gray-200",
};

const PAYMENT_BADGE: Record<PaymentMethod, string> = {
  COD: "bg-gray-100 text-gray-600 border-gray-200",
  VNPAY: "bg-sky-100 text-sky-700 border-sky-200",
  BANK_TRANSFER: "bg-violet-100 text-violet-700 border-violet-200",
};

const PAYMENT_STATUS_BADGE: Record<PaymentStatus, string> = {
  PENDING: "bg-yellow-100 text-yellow-700 border-yellow-200",
  PAID: "bg-green-100 text-green-700 border-green-200",
  REFUND_PENDING: "bg-amber-100 text-amber-700 border-amber-200",
  FAILED: "bg-red-100 text-red-700 border-red-200",
  REFUNDED: "bg-gray-100 text-gray-700 border-gray-200",
};

const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  REFUND_PENDING: "Chờ hoàn tiền",
  FAILED: "Thất bại",
  REFUNDED: "Đã hoàn tiền",
};

const NEXT_STATES: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKAGING", "CANCELLED"],
  PACKAGING: ["SHIPPING", "CANCELLED"],
  SHIPPING: ["DELIVERED"],
  DELIVERED: ["RETURN_REQUESTED"],
  CANCELLED: [],
  RETURN_REQUESTED: ["RETURNED"],
  RETURNED: [],
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("vi-VN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function userFullName(
  user: OrderStatusHistoryItem["changedByUser"],
  fallback: string,
): string {
  if (!user) return fallback;
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || fallback;
}

function parseVariantAttributes(json: string | null | undefined): string {
  if (!json) return "";
  try {
    const attrs = JSON.parse(json) as Record<string, string>;
    return Object.entries(attrs)
      .map(([k, v]) => `${k}: ${v}`)
      .join(" · ");
  } catch {
    return "";
  }
}

// ─── Loading skeleton ────────────────────────────────────────────────────────

function AdminOrderDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-28 w-full rounded-2xl" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

// ─── Section heading ──────────────────────────────────────────────────────────

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
      {children}
    </h4>
  );
}

// ─── Status history section ───────────────────────────────────────────────────

function StatusHistorySection({
  history,
  t,
}: {
  history: OrderStatusHistoryItem[];
  t: (key: string, opts?: Record<string, unknown>) => string;
}) {
  const [expanded, setExpanded] = useState(false);
  const sorted = useMemo(
    () =>
      [...history].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [history],
  );
  const preview = 3;
  const showToggle = sorted.length > preview;
  const visible = expanded ? sorted : sorted.slice(0, preview);

  if (sorted.length === 0) {
    return (
      <div className="bg-background rounded-2xl shadow-sm border border-border p-5">
        <SectionHeading>{t("orderDetail.statusHistory.title")}</SectionHeading>
        <p className="text-sm text-muted-foreground">
          {t("orderDetail.statusHistory.empty")}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-background rounded-2xl shadow-sm border border-border p-5">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t("orderDetail.statusHistory.title")} ({sorted.length})
        </h4>
        {showToggle && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            {expanded ? t("orderDetail.statusHistory.collapse") : t("orderDetail.statusHistory.expand")}
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        )}
      </div>
      <ol className="space-y-3">
        {visible.map((entry) => {
          const who = userFullName(
            entry.changedByUser,
            t("orderDetail.statusHistory.system"),
          );
          const fromLabel = entry.fromStatus
            ? t(`orderStatus.${entry.fromStatus}`)
            : t("orderDetail.statusHistory.initial");
          const toLabel = t(`orderStatus.${entry.toStatus}`);
          return (
            <li
              key={entry.id}
              className="border-l-2 border-border pl-3 py-0.5 text-sm"
            >
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                  {formatDateTime(entry.createdAt)}
                </span>
                <span className="text-foreground">
                  {fromLabel} → <span className="font-medium">{toLabel}</span>
                </span>
                <span className="text-xs text-muted-foreground">— {who}</span>
              </div>
              {entry.note && (
                <p className="text-xs italic text-muted-foreground mt-0.5">
                  {entry.note}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function AdminOrderDetail() {
  const { t } = useTranslation("admin");
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { can } = usePermission();

  const { data: order, isLoading, error } = useAdminOrder(orderId);
  const updateStatus = useUpdateOrderStatus();
  const cancelOrder = useCancelOrder();
  const confirmRefund = useConfirmRefund();

  const [nextStatus, setNextStatus] = useState<OrderStatus | "">("");
  const [refundOpen, setRefundOpen] = useState(false);

  if (isLoading) return <AdminOrderDetailSkeleton />;

  if (error || !order) {
    return (
      <div>
        <Link
          to="/quan-tri/don-hang"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft size={14} />
          {t("orderDetail.backToList")}
        </Link>
        <div className="py-24 text-center">
          <p className="text-lg text-muted-foreground">
            {t("orderDetail.notFound")}
          </p>
        </div>
      </div>
    );
  }

  const nextStates = NEXT_STATES[order.orderStatus].filter(
    (s) => s !== "CANCELLED" || can("order:force-cancel"),
  );
  const canRefund = order.orderStatus === "DELIVERED" || order.orderStatus === "RETURNED";

  const handleUpdate = () => {
    if (!nextStatus) return;
    // CANCELLED no longer goes through the generic /status endpoint —
    // it must run cancelOrderTransaction (stock restore, voucher rollback, refund handling).
    if (nextStatus === "CANCELLED") {
      cancelOrder.mutate(
        { id: order.id },
        {
          onSuccess: () => {
            toast.success(t("orders.detail.updateSuccess"));
            setNextStatus("");
          },
          onError: (err) => toast.error(getErrorMessage(err)),
        },
      );
      return;
    }
    updateStatus.mutate(
      { id: order.id, status: nextStatus as OrderStatus },
      {
        onSuccess: () => {
          toast.success(t("orders.detail.updateSuccess"));
          setNextStatus("");
        },
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );
  };

  const handleConfirmRefund = () => {
    confirmRefund.mutate(order.id, {
      onSuccess: () => toast.success("Đã ghi nhận hoàn tiền cho đơn hàng"),
      onError: (err) => toast.error(getErrorMessage(err)),
    });
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/quan-tri/don-hang");
    }
  };

  return (
    <div>
      {/* Back link */}
      <button
        onClick={handleBack}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4"
      >
        <ArrowLeft size={14} />
        {t("orderDetail.backToList")}
      </button>

      {/* Header */}
      <div className="flex flex-wrap items-center gap-3 mb-1">
        <h2 className="font-serif text-2xl text-foreground">
          {t("orderDetail.heading", { code: order.orderCode })}
        </h2>
        <span
          className={cn(
            "inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium border",
            STATUS_BADGE[order.orderStatus],
          )}
        >
          {t(`orderStatus.${order.orderStatus}`)}
        </span>
      </div>
      <p className="text-sm text-muted-foreground mb-6">
        {t("orderDetail.placedOn", { date: formatDate(order.createdAt) })}
      </p>

      {/* Timeline — only for happy-path statuses */}
      {order.orderStatus !== "CANCELLED" && (
        <div className="bg-background rounded-2xl shadow-sm border border-border px-6 py-6 mb-6">
          <OrderStatusTimeline
            order={order}
            labels={{
              PENDING: t("orderStatus.PENDING"),
              CONFIRMED: t("orderStatus.CONFIRMED"),
              PACKAGING: t("orderStatus.PACKAGING"),
              SHIPPING: t("orderStatus.SHIPPING"),
              DELIVERED: t("orderStatus.DELIVERED"),
            }}
            pendingPlaceholder={t("orderDetail.timelinePending")}
          />
        </div>
      )}

      {/* Cancelled banner (if applicable) */}
      {order.orderStatus === "CANCELLED" && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-5 py-3 mb-6 text-sm">
          {t("orderDetail.cancelledBanner", { date: formatDate(order.updatedAt) })}
        </div>
      )}

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* LEFT column */}
        <div className="lg:col-span-2 space-y-6 min-w-0">
          {/* Items */}
          <div className="bg-background rounded-2xl shadow-sm border border-border p-5">
            <SectionHeading>
              {t("orders.detail.products", { count: order.items.length })}
            </SectionHeading>
            <div className="space-y-3">
              {order.items.map((item) => {
                const variant = parseVariantAttributes(item.variantAttributes);
                return (
                  <div key={item.id} className="flex items-center gap-3">
                    <img
                      src={item.productImage || "/placeholder.svg"}
                      alt={item.productName}
                      className="w-14 h-14 rounded-lg object-cover bg-muted shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {item.productName}
                      </p>
                      {variant && (
                        <p className="text-xs text-muted-foreground truncate">
                          {variant}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {t("orders.detail.qty")} {item.quantity} ×{" "}
                        {formatVND(item.unitPrice)}
                      </p>
                    </div>
                    <p className="text-sm font-medium text-foreground shrink-0">
                      {formatVND(item.totalPrice)}
                    </p>
                  </div>
                );
              })}
            </div>

            <Separator className="my-4" />

            {/* Pricing */}
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("orders.detail.subtotal")}
                </span>
                <span className="text-foreground">
                  {formatVND(order.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("orders.detail.shippingFee")}
                </span>
                <span className="text-foreground">
                  {order.shippingFee === 0
                    ? t("orders.detail.free")
                    : formatVND(order.shippingFee)}
                </span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {t("orders.detail.discount")}
                  </span>
                  <span className="text-green-600">
                    {`− ${formatVND(order.discountAmount)}`}
                  </span>
                </div>
              )}
              <Separator className="my-2" />
              <div className="flex justify-between font-semibold">
                <span className="text-foreground">
                  {t("orders.detail.total")}
                </span>
                <span className="text-foreground">
                  {formatVND(order.finalAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {(order.notes || order.internalNotes || order.trackingNumber) && (
            <div className="bg-background rounded-2xl shadow-sm border border-border p-5">
              <SectionHeading>{t("orders.detail.notes")}</SectionHeading>
              <div className="space-y-3 text-sm">
                {order.trackingNumber && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">
                      {t("orders.detail.trackingCode")}
                    </p>
                    <p className="font-mono text-foreground">
                      {order.trackingNumber}
                    </p>
                  </div>
                )}
                {order.notes && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">
                      {t("orders.detail.customerNote")}
                    </p>
                    <p className="text-foreground">{order.notes}</p>
                  </div>
                )}
                {order.internalNotes && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">
                      {t("orders.detail.staffNote")}
                    </p>
                    <p className="text-foreground">{order.internalNotes}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Status history */}
          <StatusHistorySection history={order.statusHistory ?? []} t={t} />
        </div>

        {/* RIGHT column (sticky sidebar on lg+) */}
        <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-6">
          {/* Customer */}
          <div className="bg-background rounded-2xl shadow-sm border border-border p-5">
            <SectionHeading>{t("orders.detail.customer")}</SectionHeading>
            <p className="text-sm font-medium text-foreground">
              {order.recipientName}
            </p>
            <p className="text-sm text-muted-foreground">
              {order.recipientPhone}
            </p>
          </div>

          {/* Address */}
          <div className="bg-background rounded-2xl shadow-sm border border-border p-5">
            <SectionHeading>{t("orders.detail.shippingAddress")}</SectionHeading>
            <p className="text-sm text-foreground leading-relaxed">
              {[
                order.shippingAddress,
                order.shippingWard,
                order.shippingDistrict,
                order.shippingProvince,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          </div>

          {/* Payment */}
          <div className="bg-background rounded-2xl shadow-sm border border-border p-5">
            <SectionHeading>{t("orders.detail.paymentMethod")}</SectionHeading>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-block px-2.5 py-1 rounded-full text-xs font-medium border",
                  PAYMENT_BADGE[order.paymentMethod],
                )}
              >
                {order.paymentMethod === "COD"
                  ? t("orders.detail.cod")
                  : order.paymentMethod === "BANK_TRANSFER"
                    ? t("orders.detail.bankTransfer")
                    : order.paymentMethod}
              </span>
              <span
                className={cn(
                  "inline-block px-2.5 py-1 rounded-full text-xs font-medium border",
                  PAYMENT_STATUS_BADGE[order.paymentStatus],
                )}
              >
                {PAYMENT_STATUS_LABEL[order.paymentStatus]}
              </span>
            </div>
            {order.deliveredAt && (
              <p className="text-xs text-muted-foreground mt-2">
                {t("orderDetail.deliveredAt", {
                  date: formatDateTime(order.deliveredAt),
                })}
              </p>
            )}
            {order.paymentStatus === "REFUND_PENDING" && (
              <div className="mt-3 pt-3 border-t border-border">
                <p className="text-xs text-muted-foreground mb-2">
                  Đơn hàng đã hủy, đang chờ hoàn tiền cho khách. Sau khi đã chuyển khoản hoàn tiền, hãy bấm xác nhận để ghi nhận.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleConfirmRefund}
                  disabled={confirmRefund.isPending}
                  className="w-full h-9 rounded-none text-sm border-amber-300 text-amber-700 hover:bg-amber-50 hover:text-amber-800"
                >
                  {confirmRefund.isPending ? "Đang xác nhận…" : "Xác nhận đã hoàn tiền"}
                </Button>
              </div>
            )}
          </div>

          {/* Update status */}
          <div className="bg-background rounded-2xl shadow-sm border border-border p-5">
            <SectionHeading>{t("orders.detail.updateStatus")}</SectionHeading>
            <div className="mb-3">
              <p className="text-xs text-muted-foreground mb-1">
                {t("orders.detail.currentStatus")}
              </p>
              <span
                className={cn(
                  "inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border",
                  STATUS_BADGE[order.orderStatus],
                )}
              >
                {t(`orderStatus.${order.orderStatus}`)}
              </span>
            </div>
            {nextStates.length > 0 ? (
              <div className="flex gap-2">
                <Select
                  value={nextStatus}
                  onValueChange={(v) => setNextStatus(v as OrderStatus)}
                >
                  <SelectTrigger className="rounded-none h-9 flex-1 text-sm">
                    <SelectValue placeholder={t("orders.detail.selectStatus")} />
                  </SelectTrigger>
                  <SelectContent>
                    {nextStates.map((s) => (
                      <SelectItem key={s} value={s}>
                        {t(`orderStatus.${s}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  onClick={handleUpdate}
                  disabled={!nextStatus || updateStatus.isPending || cancelOrder.isPending}
                  className="rounded-none h-9 px-4 font-light shrink-0"
                  style={{
                    background: "hsl(var(--brand))",
                    color: "hsl(var(--brand-foreground))",
                  }}
                >
                  {updateStatus.isPending || cancelOrder.isPending
                    ? t("orders.detail.updating")
                    : t("orders.detail.update")}
                </Button>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {t("orders.detail.noNextStatus")}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="bg-background rounded-2xl shadow-sm border border-border p-5">
            <SectionHeading>{t("orderDetail.actions.title")}</SectionHeading>
            <div className="flex flex-col gap-2">
              {canRefund && (
                <Button
                  variant="outline"
                  onClick={() => setRefundOpen(true)}
                  className="h-9 rounded-none text-sm text-amber-700 border-amber-300 hover:bg-amber-50 hover:text-amber-800"
                >
                  {t("orderDetail.actions.refund")}
                </Button>
              )}
              <PrintDocuments order={buildPrintableOrder(order)} />
            </div>
          </div>
        </div>
      </div>

      {/* Refund dialog */}
      {canRefund && (
        <RefundDialog
          open={refundOpen}
          onOpenChange={setRefundOpen}
          order={{
            id: order.id,
            orderCode: order.orderCode,
            finalAmount: order.finalAmount,
            paymentMethod: order.paymentMethod,
            items: order.items.map((i) => ({
              id: i.id,
              productName: i.productName,
              quantity: i.quantity,
              totalPrice: i.totalPrice,
            })),
          }}
          onConfirm={(_data: RefundData) => {
            setRefundOpen(false);
          }}
        />
      )}
    </div>
  );
}

// ─── Build printable order (same shape as list row) ──────────────────────────

function buildPrintableOrder(order: Order): PrintableOrder {
  return {
    id: order.id,
    orderNumber: order.orderCode,
    orderedAt: order.createdAt,
    customer: {
      fullName: order.recipientName,
      email: "",
      phone: order.recipientPhone,
      address: [
        order.shippingAddress,
        order.shippingWard,
        order.shippingDistrict,
        order.shippingProvince,
      ]
        .filter(Boolean)
        .join(", "),
    },
    items: order.items.map((i) => ({
      productName: i.productName,
      variant: parseVariantAttributes(i.variantAttributes),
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
  };
}
