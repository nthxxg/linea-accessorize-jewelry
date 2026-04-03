import { useEffect, useState } from "react";
import Check from "lucide-react/dist/esm/icons/check";
import AlertCircle from "lucide-react/dist/esm/icons/alert-circle";
import MapPin from "lucide-react/dist/esm/icons/map-pin";
import CreditCard from "lucide-react/dist/esm/icons/credit-card";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { formatVND } from "@/lib/utils";

interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productImage?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

interface Order {
  id: string;
  orderCode: string;
  totalAmount: number;
  discountAmount: number;
  shippingFee: number;
  finalAmount: number;
  paymentMethod: "COD" | "VNPAY" | "BANK_TRANSFER";
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  orderStatus: "CONFIRMED";
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  createdAt: string;
  items: OrderItem[];
}

const MOCK_ORDER: Order = {
  id: "ord-001",
  orderCode: "ORD-2026-0312",
  totalAmount: 7450000,
  discountAmount: 500000,
  shippingFee: 30000,
  finalAmount: 6980000,
  paymentMethod: "VNPAY",
  paymentStatus: "PAID",
  orderStatus: "CONFIRMED",
  recipientName: "Nguyễn Thị Linh",
  recipientPhone: "+84 901 234 567",
  shippingAddress: "42 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
  createdAt: "2026-03-12T10:30:00Z",
  items: [
    {
      id: "oi-1",
      productId: "p1",
      productName: "Nhẫn Kim Cương Halo",
      productImage: "/placeholder.svg",
      quantity: 1,
      unitPrice: 3850000,
      totalPrice: 3850000,
    },
    {
      id: "oi-2",
      productId: "p2",
      productName: "Bông Tai Ngọc Trai Biển",
      productImage: "/placeholder.svg",
      quantity: 2,
      unitPrice: 1200000,
      totalPrice: 2400000,
    },
    {
      id: "oi-3",
      productId: "p3",
      productName: "Vòng Tay Vàng Hồng Eclipse",
      productImage: "/placeholder.svg",
      quantity: 1,
      unitPrice: 1200000,
      totalPrice: 1200000,
    },
  ],
};

const USER_EMAIL = "nguyenlinh@email.com";

const PAYMENT_LABELS: Record<Order["paymentMethod"], string> = {
  COD: "Thanh toán khi nhận hàng",
  VNPAY: "VNPay",
  BANK_TRANSFER: "Chuyển khoản ngân hàng",
};

function addBusinessDays(date: Date, days: number): Date {
  const result = new Date(date);
  let added = 0;
  while (added < days) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();
    if (day !== 0 && day !== 6) added++;
  }
  return result;
}

const DATE_FMT: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
};

export default function OrderConfirmation() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setOrder(MOCK_ORDER);
      setLoading(false);
    }, 1500);
    return () => clearTimeout(t);
  }, []);

  const estimatedFrom = order
    ? addBusinessDays(new Date(order.createdAt), 3).toLocaleDateString("vi-VN", DATE_FMT)
    : "";
  const estimatedTo = order
    ? addBusinessDays(new Date(order.createdAt), 5).toLocaleDateString("vi-VN", DATE_FMT)
    : "";

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <style>{`
        @keyframes scaleIn {
          from { transform: scale(0); opacity: 0; }
          to   { transform: scale(1); opacity: 1; }
        }
        .animate-scale-in { animation: scaleIn 0.5s ease-out both; }
      `}</style>

      <Header />

      <main className="max-w-4xl mx-auto px-6 py-12">
        {loading ? (
          /* ── Loading state ── */
          <div className="space-y-6">
            <div className="flex flex-col items-center gap-4 py-12">
              <Skeleton className="w-16 h-16 rounded-full" />
              <Skeleton className="h-6 w-64" />
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-72" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Skeleton className="h-64 rounded-none" />
              <div className="space-y-6">
                <Skeleton className="h-48 rounded-none" />
                <Skeleton className="h-32 rounded-none" />
              </div>
            </div>
          </div>
        ) : order === null ? (
          /* ── Error state ── */
          <div className="py-24 text-center">
            <AlertCircle size={48} className="mx-auto text-destructive" />
            <p className="text-xl font-light mt-4" style={{ fontFamily: "serif" }}>
              Không tìm thấy đơn hàng
            </p>
            <Button variant="outline" className="rounded-none mt-6" asChild>
              <Link to="/tai-khoan/don-hang">Xem đơn hàng của tôi</Link>
            </Button>
          </div>
        ) : (
          <>
            {/* ── Success hero ── */}
            <div className="text-center py-12">
              <div
                className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto animate-scale-in"
              >
                <Check size={32} className="text-green-600" />
              </div>
              <h1
                className="text-2xl font-light mt-6"
                style={{ fontFamily: "serif" }}
              >
                Cảm ơn bạn đã đặt hàng!
              </h1>
              <p className="font-mono font-semibold text-lg mt-2">
                Đơn hàng #{order.orderCode}
              </p>
              <p className="text-muted-foreground mt-2 text-sm">
                Xác nhận đã được gửi đến {USER_EMAIL}
              </p>
            </div>

            {/* ── Two-column grid ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
              {/* Left: Order summary */}
              <div className="bg-muted/20 p-8">
                <h2
                  className="text-lg font-light mb-6"
                  style={{ fontFamily: "serif" }}
                >
                  Tóm tắt đơn hàng
                </h2>

                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <img
                        src={item.productImage ?? "/placeholder.svg"}
                        alt={item.productName}
                        className="w-12 h-12 object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm leading-snug">
                          {item.productName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          SL: {item.quantity}
                        </p>
                        <p className="text-sm">{formatVND(item.unitPrice)}</p>
                      </div>
                      <p className="font-medium text-sm flex-shrink-0">
                        {formatVND(item.totalPrice)}
                      </p>
                    </div>
                  ))}
                </div>

                <Separator className="my-4" />

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tạm tính</span>
                    <span>{formatVND(order.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Vận chuyển</span>
                    <span>{formatVND(order.shippingFee)}</span>
                  </div>
                  {order.discountAmount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Giảm giá</span>
                      <span>-{formatVND(order.discountAmount)}</span>
                    </div>
                  )}
                </div>

                <Separator className="my-4" />

                <div className="flex justify-between font-semibold">
                  <span>Tổng cộng</span>
                  <span className="text-lg">{formatVND(order.finalAmount)}</span>
                </div>
              </div>

              {/* Right: Delivery + Payment */}
              <div className="space-y-6">
                {/* Delivery info */}
                <div className="bg-muted/20 p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <MapPin size={16} className="text-muted-foreground" />
                    <h2
                      className="text-lg font-light"
                      style={{ fontFamily: "serif" }}
                    >
                      Thông tin giao hàng
                    </h2>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex gap-2">
                      <span className="text-muted-foreground min-w-[80px]">Người nhận:</span>
                      <span className="font-medium">{order.recipientName}</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-muted-foreground min-w-[80px]">Điện thoại:</span>
                      <span>{order.recipientPhone}</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-muted-foreground min-w-[80px]">Địa chỉ:</span>
                      <span>{order.shippingAddress}</span>
                    </div>
                  </div>

                  <Separator className="my-3" />

                  <p className="text-sm">
                    <span className="text-muted-foreground">Dự kiến giao hàng: </span>
                    <span className="font-medium">
                      {estimatedFrom} – {estimatedTo}
                    </span>
                  </p>
                </div>

                {/* Payment method */}
                <div className="bg-muted/20 p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <CreditCard size={16} className="text-muted-foreground" />
                    <h2
                      className="text-lg font-light"
                      style={{ fontFamily: "serif" }}
                    >
                      Phương thức thanh toán
                    </h2>
                  </div>

                  <p className="text-sm font-medium mb-3">
                    {PAYMENT_LABELS[order.paymentMethod]}
                  </p>

                  {order.paymentStatus === "PAID" ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium bg-green-100 text-green-700">
                      Đã thanh toán
                    </span>
                  ) : order.paymentStatus === "PENDING" ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium bg-amber-100 text-amber-700">
                      Đang chờ
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium bg-red-100 text-red-700">
                      {order.paymentStatus}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* ── CTA buttons ── */}
            <div className="flex justify-center gap-4 mt-10">
              <Button
                variant="outline"
                size="lg"
                className="rounded-none"
                onClick={() => navigate("/danh-muc/cua-hang")}
              >
                Tiếp tục mua sắm
              </Button>
              <Button
                size="lg"
                className="rounded-none hover:opacity-90 transition-opacity"
                style={{ backgroundColor: "#9CBCC9", color: "#172D34" }}
                onClick={() =>
                  navigate(`/tai-khoan/don-hang/${order.id}`)
                }
              >
                Xem chi tiết đơn hàng
              </Button>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
