import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left";
import MapPin from "lucide-react/dist/esm/icons/map-pin";
import CreditCard from "lucide-react/dist/esm/icons/credit-card";
import Banknote from "lucide-react/dist/esm/icons/banknote";
import Package from "lucide-react/dist/esm/icons/package";
import CheckCircle2 from "lucide-react/dist/esm/icons/check-circle-2";
import Circle from "lucide-react/dist/esm/icons/circle";
import Truck from "lucide-react/dist/esm/icons/truck";
import ClipboardCheck from "lucide-react/dist/esm/icons/clipboard-check";
import PackageCheck from "lucide-react/dist/esm/icons/package-check";
import RotateCcw from "lucide-react/dist/esm/icons/rotate-ccw";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import { ReorderButton } from "@/components/account/ReorderButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { cn, formatVND } from "@/lib/utils";
import { toast } from "sonner";
import { useOrderDetail, useCancelMyOrder } from "@/hooks/useAccountQueries";
import { getErrorMessage } from "@/services/apiClient";
import type { OrderStatus } from "@/types/api.types";

// ── Helpers ───────────────────────────────────────────────────────────────────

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

function differenceInDays(a: Date, b: Date) {
  return Math.floor((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));
}

// ── StatusBadge ───────────────────────────────────────────────────────────────

type StatusKey = "pending" | "confirmed" | "packaging" | "shipping" | "delivered" | "cancelled" | "return_requested" | "returned";

const STATUS_MAP: Record<StatusKey, { label: string; className: string }> = {
  pending:          { label: "Chờ xử lý",      className: "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50" },
  confirmed:        { label: "Đã xác nhận",    className: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50" },
  packaging:        { label: "Đang đóng gói",  className: "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-50" },
  shipping:         { label: "Đang giao",       className: "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-50" },
  delivered:        { label: "Đã giao",         className: "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50" },
  cancelled:        { label: "Đã hủy",          className: "bg-red-50 text-red-700 border-red-200 hover:bg-red-50" },
  return_requested: { label: "Yêu cầu trả hàng", className: "bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-50" },
  returned:         { label: "Đã trả hàng",     className: "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-50" },
};

function StatusBadge({ status }: { status: OrderStatus }) {
  const key = status.toLowerCase() as StatusKey;
  const config = STATUS_MAP[key] ?? STATUS_MAP.pending;
  return (
    <Badge variant="outline" className={cn("text-xs font-medium", config.className)}>
      {config.label}
    </Badge>
  );
}

// ── Timeline ─────────────────────────────────────────────────────────────────

const TIMELINE_STEPS: { key: OrderStatus; label: string }[] = [
  { key: "PENDING",    label: "Đã đặt hàng" },
  { key: "CONFIRMED",  label: "Đã xác nhận" },
  { key: "PACKAGING",  label: "Đã đóng gói" },
  { key: "SHIPPING",   label: "Đã gửi đi" },
  { key: "DELIVERED",  label: "Đã giao" },
];

const STEP_ICONS = [Package, CheckCircle2, PackageCheck, Truck, ClipboardCheck];

function getActiveStepIndex(orderStatus: OrderStatus): number {
  if (orderStatus === "CANCELLED" || orderStatus === "RETURN_REQUESTED" || orderStatus === "RETURNED") {
    return -1;
  }
  const idx = TIMELINE_STEPS.findIndex((s) => s.key === orderStatus);
  return idx >= 0 ? idx : 0;
}

// ── Loading Skeleton ─────────────────────────────────────────────────────────

function OrderDetailSkeleton() {
  return (
    <div className="px-6 md:px-10 py-10 space-y-6">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-32 w-full rounded-2xl" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Skeleton className="h-48 w-full rounded-2xl" />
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

// ── Main component ────────────────────────────────────────────────────────────

export default function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { data: order, isLoading, error } = useOrderDetail(orderId);
  const cancelOrder = useCancelMyOrder();
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnReason, setReturnReason] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);

  if (isLoading) return <OrderDetailSkeleton />;

  if (error || !order) {
    return (
      <div className="px-6 md:px-10 py-10">
        <Link
          to="/account/orders"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft size={14} />
          Quay lại đơn hàng
        </Link>
        <div className="py-24 text-center">
          <p className="text-lg text-muted-foreground">
            Không tìm thấy đơn hàng
          </p>
        </div>
      </div>
    );
  }

  const statusLower = order.orderStatus.toLowerCase() as StatusKey;
  const canCancel = statusLower === "pending" || statusLower === "confirmed";
  const canReturn =
    statusLower === "delivered" &&
    differenceInDays(new Date(), new Date(order.createdAt)) <= 7;

  const activeStepIdx = getActiveStepIndex(order.orderStatus);
  const isCancelled = order.orderStatus === "CANCELLED";

  function handleCancel() {
    cancelOrder.mutate(order!.id, {
      onSuccess: () => toast.success("Đã hủy đơn hàng thành công."),
      onError: (err) => toast.error(getErrorMessage(err)),
    });
  }

  async function handleReturnSubmit() {
    if (!returnReason.trim()) {
      toast.error("Vui lòng nhập lý do đổi trả.");
      return;
    }
    setSubmittingReturn(true);
    await new Promise((r) => setTimeout(r, 1200));
    setSubmittingReturn(false);
    setReturnOpen(false);
    setReturnReason("");
    toast.success(
      "Yêu cầu đổi trả đã được gửi. Chúng tôi sẽ xem xét trong 1-2 ngày làm việc.",
    );
  }

  return (
    <div className="px-6 md:px-10 py-10">
      {/* ── Back link ── */}
      <Link
        to="/account/orders"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
      >
        <ArrowLeft size={14} />
        Quay lại đơn hàng
      </Link>

      {/* ── Order header ── */}
      <div className="flex flex-wrap items-center gap-3 mb-2">
        <h2 className="font-serif text-2xl text-foreground">
          Đơn hàng #{order.orderCode}
        </h2>
        <StatusBadge status={order.orderStatus} />
      </div>
      <p className="text-sm text-muted-foreground mb-8">
        Đặt ngày {formatDate(order.createdAt)}
      </p>

      {/* ── Delivery Timeline ── */}
      {!isCancelled && (
        <Card className="rounded-2xl shadow-sm mb-8">
          <CardContent className="px-6 py-6">
            <div className="flex flex-col md:flex-row gap-6 md:gap-0">
              {TIMELINE_STEPS.map((step, idx) => {
                const Icon = STEP_ICONS[idx] ?? Circle;
                const completed = idx <= activeStepIdx;
                const isActive = idx === activeStepIdx;
                return (
                  <div
                    key={step.key}
                    className="flex-1 flex md:flex-col items-center md:items-center gap-4 md:gap-0 relative"
                  >
                    {idx > 0 && (
                      <div
                        className={cn(
                          "hidden md:block absolute top-[20px] right-[50%] left-[-50%] h-px",
                          completed
                            ? "bg-[hsl(var(--primary))]"
                            : "bg-border",
                        )}
                      />
                    )}
                    {idx > 0 && (
                      <div
                        className={cn(
                          "md:hidden absolute left-[19px] top-[-24px] w-px h-6",
                          completed
                            ? "bg-[hsl(var(--primary))]"
                            : "bg-border",
                        )}
                      />
                    )}
                    <div className="relative shrink-0 z-10">
                      {isActive && (
                        <span
                          className="absolute inset-0 rounded-full animate-pulse"
                          style={{
                            boxShadow:
                              "0 0 0 4px hsl(var(--primary)/0.25)",
                          }}
                        />
                      )}
                      <div
                        className={cn(
                          "h-10 w-10 rounded-full flex items-center justify-center transition-colors",
                          completed
                            ? "bg-[hsl(var(--primary))]"
                            : "bg-muted border border-border",
                        )}
                      >
                        <Icon
                          size={16}
                          className={
                            completed
                              ? "text-white"
                              : "text-muted-foreground"
                          }
                        />
                      </div>
                    </div>
                    <div className="md:mt-2.5 text-left md:text-center min-w-0">
                      <p
                        className={cn(
                          "text-xs font-medium font-sans",
                          completed
                            ? "text-foreground"
                            : "text-muted-foreground",
                          isActive && "text-[hsl(var(--primary))]",
                        )}
                      >
                        {step.label}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {completed ? (
                          idx === 0
                            ? formatDateTime(order.createdAt)
                            : idx === activeStepIdx
                              ? formatDateTime(order.updatedAt)
                              : ""
                        ) : (
                          "Chờ xử lý"
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Two-column layout ── */}
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
        {/* ── LEFT: Items + Actions ── */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Items table */}
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="px-6 pb-2">
              <CardTitle className="font-serif text-lg font-normal text-foreground">
                Sản phẩm đã đặt
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6 font-sans text-xs uppercase tracking-wider">
                      Sản phẩm
                    </TableHead>
                    <TableHead className="font-sans text-xs uppercase tracking-wider text-center w-16">
                      SL
                    </TableHead>
                    <TableHead className="font-sans text-xs uppercase tracking-wider text-right w-32">
                      Đơn giá
                    </TableHead>
                    <TableHead className="pr-6 font-sans text-xs uppercase tracking-wider text-right w-32">
                      Thành tiền
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="pl-6 py-4">
                        <div className="flex items-center gap-3">
                          {item.productImage && (
                            <img
                              src={item.productImage}
                              alt={item.productName}
                              className="h-12 w-12 rounded-lg object-cover shrink-0 bg-muted"
                            />
                          )}
                          <div>
                            <p className="text-sm font-medium text-foreground leading-tight">
                              {item.productName}
                            </p>
                            {item.variantAttributes && (() => {
                              try {
                                const attrs = JSON.parse(item.variantAttributes);
                                return (
                                  <p className="text-xs text-muted-foreground mt-0.5">
                                    {Object.values(attrs as Record<string, string>).join(" · ")}
                                  </p>
                                );
                              } catch { return null; }
                            })()}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-center text-muted-foreground">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-sm text-right text-muted-foreground">
                        {formatVND(item.unitPrice)}
                      </TableCell>
                      <TableCell className="pr-6 text-sm text-right font-medium text-foreground">
                        {formatVND(item.totalPrice)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* ── Conditional Actions ── */}
          <div className="flex flex-wrap gap-3">
            <ReorderButton
              orderId={order.id}
              orderNumber={order.orderCode}
              items={order.items.map((item) => ({
                productId: item.productId,
                productName: item.productName,
                variant: "",
                imageUrl: item.productImage ?? "",
                quantity: item.quantity,
                price: item.unitPrice,
                maxStock: 99,
              }))}
            />
            {canCancel && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="border-destructive text-destructive hover:bg-destructive/5 hover:text-destructive"
                    disabled={cancelOrder.isPending}
                  >
                    {cancelOrder.isPending ? (
                      <>
                        <Loader2 size={14} className="animate-spin mr-2" />
                        Đang hủy…
                      </>
                    ) : (
                      "Hủy đơn hàng"
                    )}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Hủy đơn hàng này?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Bạn có chắc muốn hủy đơn hàng{" "}
                      <strong>#{order.orderCode}</strong>? Hành động này
                      không thể hoàn tác. Hoàn tiền sẽ được xử lý trong 3–5
                      ngày làm việc.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Giữ đơn hàng</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleCancel}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Có, hủy đơn
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}

            {canReturn && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setReturnOpen(true)}
                  className="gap-2"
                >
                  <RotateCcw size={14} />
                  Yêu cầu đổi trả
                </Button>

                <Dialog open={returnOpen} onOpenChange={setReturnOpen}>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="font-serif font-normal text-lg">
                        Yêu cầu đổi trả
                      </DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-muted-foreground -mt-2">
                      Vui lòng mô tả lý do đổi trả. Đội ngũ của chúng tôi sẽ
                      xem xét yêu cầu trong 1–2 ngày làm việc.
                    </p>
                    <Textarea
                      placeholder="Ví dụ: Sản phẩm bị hỏng, sai kích cỡ, v.v."
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      className="min-h-[100px] resize-none text-sm"
                    />
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant="outline" size="sm">
                          Hủy
                        </Button>
                      </DialogClose>
                      <Button
                        size="sm"
                        disabled={submittingReturn}
                        onClick={handleReturnSubmit}
                        style={{
                          background: "hsl(var(--primary))",
                          color: "hsl(var(--primary-foreground))",
                        }}
                      >
                        {submittingReturn ? "Đang gửi…" : "Gửi yêu cầu"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </>
            )}
          </div>
        </div>

        {/* ── RIGHT: Info cards (320px) ── */}
        <div className="w-full lg:w-80 shrink-0 space-y-4">
          {/* Shipping Address */}
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="px-5 pt-5 pb-2">
              <div className="flex items-center gap-2">
                <MapPin size={14} style={{ color: "hsl(var(--primary))" }} />
                <CardTitle className="font-sans text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Địa chỉ giao hàng
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <p className="text-sm font-medium text-foreground">
                {order.recipientName}
              </p>
              <p className="text-sm text-muted-foreground mt-0.5">
                {order.recipientPhone}
              </p>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                {order.shippingAddress}
              </p>
            </CardContent>
          </Card>

          {/* Payment Method */}
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="px-5 pt-5 pb-2">
              <div className="flex items-center gap-2">
                <CreditCard
                  size={14}
                  style={{ color: "hsl(var(--primary))" }}
                />
                <CardTitle className="font-sans text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Phương thức thanh toán
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <div className="flex items-center gap-2">
                {order.paymentMethod === "COD" ? (
                  <Banknote size={18} className="text-foreground" />
                ) : (
                  <CreditCard size={18} className="text-foreground" />
                )}
                <span className="text-sm font-medium text-foreground">
                  {order.paymentMethod === "COD"
                    ? "Thanh toán khi nhận hàng"
                    : order.paymentMethod === "VNPAY"
                      ? "VNPay"
                      : "Chuyển khoản ngân hàng"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Order Summary */}
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="px-5 pt-5 pb-2">
              <CardTitle className="font-sans text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Tóm tắt đơn hàng
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tạm tính</span>
                <span className="text-foreground">
                  {formatVND(order.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Vận chuyển</span>
                <span className="text-foreground">
                  {formatVND(order.shippingFee)}
                </span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Giảm giá voucher
                  </span>
                  <span className="text-emerald-600">
                    −{formatVND(order.discountAmount)}
                  </span>
                </div>
              )}
              <Separator className="my-2" />
              <div className="flex justify-between">
                <span className="text-sm font-semibold text-foreground">
                  Tổng cộng
                </span>
                <span
                  className="text-base font-bold"
                  style={{ color: "hsl(var(--primary))" }}
                >
                  {formatVND(order.finalAmount)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
