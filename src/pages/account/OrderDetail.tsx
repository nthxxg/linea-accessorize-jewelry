import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  CreditCard,
  Banknote,
  Package,
  CheckCircle2,
  Circle,
  Truck,
  ClipboardCheck,
  PackageCheck,
  RotateCcw,
} from "lucide-react";
import { ReorderButton } from "@/components/account/ReorderButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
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
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ── Types ─────────────────────────────────────────────────────────────────────

type OrderStatus = "pending" | "confirmed" | "shipping" | "delivered" | "cancelled";
type PaymentMethod = "COD" | "VNPAY" | "CARD";

interface TimelineStep {
  step: string;
  completedAt?: string;
}

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  orderedAt: string;
  estimatedDelivery?: string;
  timeline: TimelineStep[];
  items: {
    productId: string;
    productName: string;
    variant: string;
    imageUrl: string;
    quantity: number;
    unitPrice: number;
  }[];
  shippingAddress: {
    recipientName: string;
    phone: string;
    fullAddress: string;
  };
  paymentMethod: PaymentMethod;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
}

// ── Mock data ─────────────────────────────────────────────────────────────────

const MOCK_ORDER: OrderDetail = {
  id: "ord-001",
  orderNumber: "ORD-2024-001",
  status: "shipping",
  orderedAt: "2025-01-15T08:30:00Z",
  estimatedDelivery: "2025-01-20T18:00:00Z",
  timeline: [
    { step: "Đã đặt hàng",  completedAt: "2025-01-15T08:30:00Z" },
    { step: "Đã xác nhận",  completedAt: "2025-01-15T10:15:00Z" },
    { step: "Đã đóng gói",  completedAt: "2025-01-16T09:00:00Z" },
    { step: "Đã gửi đi",    completedAt: "2025-01-17T14:20:00Z" },
    { step: "Đã giao",      completedAt: undefined },
  ],
  items: [
    {
      productId: "p1",
      productName: "Halo Diamond Ring",
      variant: "Size 7 · Rose Gold",
      imageUrl: "/arcus-bracelet.png",
      quantity: 1,
      unitPrice: 2_850_000,
    },
    {
      productId: "p2",
      productName: "Eclipse Drop Earrings",
      variant: "Sterling Silver",
      imageUrl: "/earrings-collection.png",
      quantity: 2,
      unitPrice: 1_200_000,
    },
  ],
  shippingAddress: {
    recipientName: "Sophia Laurent",
    phone: "+84 901 234 567",
    fullAddress: "12 Nguyen Hue Blvd, Ben Nghe Ward, District 1, Ho Chi Minh City",
  },
  paymentMethod: "VNPAY",
  subtotal: 5_250_000,
  shippingFee: 30_000,
  discount: 280_000,
  total: 5_000_000,
};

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

function formatVND(amount: number) {
  return `₫${amount.toLocaleString("en-US")}`;
}

function differenceInDays(a: Date, b: Date) {
  return Math.floor((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));
}

// ── StatusBadge ───────────────────────────────────────────────────────────────

const STATUS_MAP: Record<OrderStatus, { label: string; className: string }> = {
  pending:   { label: "Chờ xử lý",   className: "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50" },
  confirmed: { label: "Đã xác nhận", className: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50" },
  shipping:  { label: "Đang giao",  className: "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-50" },
  delivered: { label: "Đã giao", className: "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50" },
  cancelled: { label: "Đã hủy", className: "bg-red-50 text-red-700 border-red-200 hover:bg-red-50" },
};

function StatusBadge({ status }: { status: OrderStatus }) {
  const { label, className } = STATUS_MAP[status];
  return (
    <Badge variant="outline" className={cn("text-xs font-medium", className)}>
      {label}
    </Badge>
  );
}

// ── Timeline step icons ───────────────────────────────────────────────────────

const STEP_ICONS = [Package, CheckCircle2, PackageCheck, Truck, ClipboardCheck];

// ── Main component ────────────────────────────────────────────────────────────

export default function OrderDetail() {
  const { orderId } = useParams<{ orderId: string }>();
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnReason, setReturnReason] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);

  // In a real app: fetch by orderId. For now, always show the mock.
  const order = MOCK_ORDER;

  const canCancel  = order.status === "pending" || order.status === "confirmed";
  const canReturn  = order.status === "delivered" &&
    differenceInDays(new Date(), new Date(order.orderedAt)) <= 7;

  // Current active step index (first step without completedAt)
  const activeStepIdx = order.timeline.findIndex((s) => !s.completedAt);

  function handleCancel() {
    toast.success("Đã hủy đơn hàng thành công.");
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
    toast.success("Yêu cầu đổi trả đã được gửi. Chúng tôi sẽ xem xét trong 1-2 ngày làm việc.");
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
          Đơn hàng #{order.orderNumber}
        </h2>
        <StatusBadge status={order.status} />
      </div>
      <p className="text-sm text-muted-foreground mb-8">
        Đặt ngày {formatDate(order.orderedAt)}
        {order.estimatedDelivery && (
          <> &nbsp;·&nbsp; Dự kiến giao: {formatDate(order.estimatedDelivery)}</>
        )}
      </p>

      {/* ── Delivery Timeline ── */}
      <Card className="rounded-2xl shadow-sm mb-8">
        <CardContent className="px-6 py-6">
          {/* Horizontal on desktop, vertical on mobile */}
          <div className="flex flex-col md:flex-row gap-6 md:gap-0">
            {order.timeline.map((step, idx) => {
              const Icon = STEP_ICONS[idx] ?? Circle;
              const completed = !!step.completedAt;
              const isActive  = idx === activeStepIdx;
              const isLast    = idx === order.timeline.length - 1;

              return (
                <div
                  key={step.step}
                  className="flex-1 flex md:flex-col items-center md:items-center gap-4 md:gap-0 relative"
                >
                  {/* Connector line — left of step on desktop */}
                  {idx > 0 && (
                    <div
                      className={cn(
                        "hidden md:block absolute top-[20px] right-[50%] left-[-50%] h-px",
                        completed ? "bg-[hsl(var(--gold))]" : "bg-border",
                      )}
                    />
                  )}
                  {/* Connector line — mobile (vertical) */}
                  {idx > 0 && (
                    <div
                      className={cn(
                        "md:hidden absolute left-[19px] top-[-24px] w-px h-6",
                        completed ? "bg-[hsl(var(--gold))]" : "bg-border",
                      )}
                    />
                  )}

                  {/* Circle icon */}
                  <div className="relative shrink-0 z-10">
                    {isActive && (
                      <span
                        className="absolute inset-0 rounded-full animate-pulse"
                        style={{ boxShadow: "0 0 0 4px hsl(var(--gold)/0.25)" }}
                      />
                    )}
                    <div
                      className={cn(
                        "h-10 w-10 rounded-full flex items-center justify-center transition-colors",
                        completed
                          ? "bg-[hsl(var(--gold))]"
                          : "bg-muted border border-border",
                      )}
                    >
                      <Icon
                        size={16}
                        className={completed ? "text-white" : "text-muted-foreground"}
                      />
                    </div>
                  </div>

                  {/* Labels */}
                  <div className="md:mt-2.5 text-left md:text-center min-w-0">
                    <p
                      className={cn(
                        "text-xs font-medium font-sans",
                        completed ? "text-foreground" : "text-muted-foreground",
                        isActive && "text-[hsl(var(--gold))]",
                      )}
                    >
                      {step.step}
                    </p>
                    {step.completedAt ? (
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {formatDateTime(step.completedAt)}
                      </p>
                    ) : (
                      <p className="text-[10px] text-muted-foreground mt-0.5">Chờ xử lý</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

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
                    <TableRow key={item.productId}>
                      <TableCell className="pl-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.imageUrl}
                            alt={item.productName}
                            className="h-12 w-12 rounded-lg object-cover shrink-0 bg-muted"
                          />
                          <div>
                            <p className="text-sm font-medium text-foreground leading-tight">
                              {item.productName}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {item.variant}
                            </p>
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
                        {formatVND(item.unitPrice * item.quantity)}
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
              orderNumber={order.orderNumber}
              items={order.items.map((item) => ({
                productId: item.productId,
                productName: item.productName,
                variant: item.variant,
                imageUrl: item.imageUrl,
                quantity: item.quantity,
                price: item.unitPrice,
                maxStock: item.productId === "p1" ? 0 : 5,
              }))}
            />
            {canCancel && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="border-destructive text-destructive hover:bg-destructive/5 hover:text-destructive">
                    Hủy đơn hàng
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Hủy đơn hàng này?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Bạn có chắc muốn hủy đơn hàng <strong>#{order.orderNumber}</strong>? Hành động
                      này không thể hoàn tác. Hoàn tiền sẽ được xử lý trong 3–5 ngày làm việc.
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
                      Vui lòng mô tả lý do đổi trả. Đội ngũ của chúng tôi sẽ xem xét yêu cầu
                      trong 1–2 ngày làm việc.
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
                          background: "hsl(var(--gold))",
                          color: "hsl(var(--gold-foreground))",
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
                <MapPin size={14} style={{ color: "hsl(var(--gold))" }} />
                <CardTitle className="font-sans text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Địa chỉ giao hàng
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <p className="text-sm font-medium text-foreground">{order.shippingAddress.recipientName}</p>
              <p className="text-sm text-muted-foreground mt-0.5">{order.shippingAddress.phone}</p>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                {order.shippingAddress.fullAddress}
              </p>
            </CardContent>
          </Card>

          {/* Payment Method */}
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="px-5 pt-5 pb-2">
              <div className="flex items-center gap-2">
                <CreditCard size={14} style={{ color: "hsl(var(--gold))" }} />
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
                    : "Thẻ tín dụng / Thẻ ghi nợ"}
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
                <span className="text-foreground">{formatVND(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Vận chuyển</span>
                <span className="text-foreground">{formatVND(order.shippingFee)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Giảm giá voucher</span>
                  <span className="text-emerald-600">−{formatVND(order.discount)}</span>
                </div>
              )}
              <Separator className="my-2" />
              <div className="flex justify-between">
                <span className="text-sm font-semibold text-foreground">Tổng cộng</span>
                <span
                  className="text-base font-bold"
                  style={{ color: "hsl(var(--gold))" }}
                >
                  {formatVND(order.total)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
