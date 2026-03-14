import { useState } from "react";
import ShoppingBag from "lucide-react/dist/esm/icons/shopping-bag";
import Minus from "lucide-react/dist/esm/icons/minus";
import Plus from "lucide-react/dist/esm/icons/plus";
import { Link } from "react-router-dom";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import type { CartItem } from "@/types/api.types";

const MOCK_ITEMS: CartItem[] = [
  {
    productId: "p1",
    name: "Nhẫn Kim Cương Halo",
    slug: "nhan-kim-cuong-halo",
    price: 4500000,
    discountPrice: 3850000,
    image: "/placeholder.svg",
    category: "Nhẫn",
    quantity: 1,
    maxStock: 5,
  },
  {
    productId: "p2",
    name: "Bông Tai Ngọc Trai Biển",
    slug: "bong-tai-ngoc-trai-bien",
    price: 1200000,
    discountPrice: null,
    image: "/placeholder.svg",
    category: "Bông Tai",
    quantity: 2,
    maxStock: 10,
  },
  {
    productId: "p3",
    name: "Vòng Tay Vàng Hồng Eclipse",
    slug: "vong-tay-vang-hong-eclipse",
    price: 2800000,
    discountPrice: 2400000,
    image: "/placeholder.svg",
    category: "Vòng Tay",
    quantity: 1,
    maxStock: 3,
  },
];

const formatVND = (n: number) => `₫${n.toLocaleString("vi-VN")}`;

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>(MOCK_ITEMS);
  const [voucherCode, setVoucherCode] = useState("");

  const updateQuantity = (productId: string, newQty: number) => {
    if (newQty <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
    } else {
      setItems((prev) =>
        prev.map((i) =>
          i.productId === productId
            ? { ...i, quantity: Math.min(newQty, i.maxStock) }
            : i
        )
      );
    }
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const subtotal = items.reduce((sum, item) => {
    const price = item.discountPrice ?? item.price;
    return sum + price * item.quantity;
  }, 0);

  const shippingFee = subtotal >= 2000000 ? 0 : 30000;
  const total = subtotal + shippingFee;

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <Header />

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Page heading */}
        <div className="flex items-baseline justify-between mb-8">
          <h1 className="text-2xl font-light" style={{ fontFamily: "serif" }}>
            Giỏ hàng
          </h1>
          {items.length > 0 && (
            <span className="text-sm text-muted-foreground">
              {items.reduce((s, i) => s + i.quantity, 0)} sản phẩm
            </span>
          )}
        </div>

        {items.length === 0 ? (
          /* ── Empty state ── */
          <div className="py-24 text-center">
            <ShoppingBag size={48} className="mx-auto text-muted-foreground" />
            <p
              className="text-xl font-light mt-4"
              style={{ fontFamily: "serif" }}
            >
              Giỏ hàng của bạn đang trống
            </p>
            <Button
              variant="outline"
              className="rounded-none mt-6"
              asChild
            >
              <Link to="/category/shop">Tiếp tục mua sắm</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* ── Left: Cart items ── */}
            <div className="lg:col-span-2 space-y-3">
              {items.map((item) => {
                const unitPrice = item.discountPrice ?? item.price;
                const lineTotal = unitPrice * item.quantity;

                return (
                  <div
                    key={item.productId}
                    className="flex gap-4 bg-muted/20 p-4"
                  >
                    {/* Image */}
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-20 object-cover flex-shrink-0"
                    />

                    {/* Center info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm leading-snug">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {item.category}
                      </p>
                      <p
                        className="text-sm mt-1 font-medium"
                        style={{ color: "#C9A96E" }}
                      >
                        {formatVND(unitPrice)}
                      </p>
                    </div>

                    {/* Right: qty + subtotal + remove */}
                    <div className="flex flex-col items-end gap-2 flex-shrink-0">
                      {/* Quantity controls */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            updateQuantity(item.productId, item.quantity - 1)
                          }
                          className="w-7 h-7 border border-border flex items-center justify-center text-sm hover:bg-muted/50 transition-colors"
                          aria-label="Giảm số lượng"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-8 text-center text-sm font-medium">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            updateQuantity(item.productId, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.maxStock}
                          className="w-7 h-7 border border-border flex items-center justify-center text-sm hover:bg-muted/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          aria-label="Tăng số lượng"
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      {/* Line subtotal */}
                      <p className="font-semibold text-sm">
                        {formatVND(lineTotal)}
                      </p>

                      {/* Remove link */}
                      <button
                        onClick={() => removeItem(item.productId)}
                        className="text-xs text-muted-foreground underline hover:text-destructive transition-colors"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Continue shopping */}
              <div className="pt-2">
                <Button variant="outline" className="rounded-none" asChild>
                  <Link to="/category/shop">Tiếp tục mua sắm</Link>
                </Button>
              </div>
            </div>

            {/* ── Right: Order summary ── */}
            <div className="lg:col-span-1">
              <div className="bg-muted/20 p-6 sticky top-6">
                <h2
                  className="text-lg font-light mb-4"
                  style={{ fontFamily: "serif" }}
                >
                  Tóm tắt đơn hàng
                </h2>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tạm tính</span>
                    <span>{formatVND(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Vận chuyển tiêu chuẩn
                    </span>
                    <span>
                      {shippingFee === 0 ? (
                        <span className="text-green-600">Miễn phí</span>
                      ) : (
                        formatVND(shippingFee)
                      )}
                    </span>
                  </div>
                </div>

                <Separator className="my-4" />

                {/* Voucher */}
                <div className="flex gap-2">
                  <Input
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value)}
                    placeholder="Mã giảm giá"
                    className="rounded-none flex-1 text-sm h-9"
                  />
                  <Button
                    variant="outline"
                    className="rounded-none h-9 px-3 text-sm"
                    onClick={() => console.log("Apply voucher", voucherCode)}
                  >
                    Áp dụng
                  </Button>
                </div>

                <Separator className="my-4" />

                {/* Total */}
                <div className="flex justify-between font-semibold">
                  <span>Tổng cộng</span>
                  <span className="text-lg">{formatVND(total)}</span>
                </div>

                {/* Checkout button */}
                <Button
                  size="lg"
                  className="w-full rounded-none mt-4 text-white hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: "#C9A96E" }}
                  onClick={() => console.log("Navigate to /checkout")}
                >
                  Tiến hành thanh toán
                </Button>

                <p className="text-xs text-muted-foreground text-center mt-3">
                  Miễn phí vận chuyển cho đơn hàng trên ₫2.000.000
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
