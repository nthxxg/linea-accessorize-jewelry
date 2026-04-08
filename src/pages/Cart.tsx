import { useState } from "react";
import { useTranslation } from "react-i18next";
import ShoppingBag from "lucide-react/dist/esm/icons/shopping-bag";
import Minus from "lucide-react/dist/esm/icons/minus";
import Plus from "lucide-react/dist/esm/icons/plus";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { formatVND } from "@/lib/utils";
import { useCartStore, selectCartSubtotal } from "@/stores/cartStore";
import { orderService } from "@/services/orderService";
import { toast } from "sonner";
import type { Voucher } from "@/types/api.types";

export default function CartPage() {
  const { t } = useTranslation('shop');
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotal = useCartStore(selectCartSubtotal);
  const navigate = useNavigate();

  const [voucherCode, setVoucherCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [applyingVoucher, setApplyingVoucher] = useState(false);

  const discountAmount = appliedVoucher
    ? appliedVoucher.type === "PERCENTAGE"
      ? Math.min(
          (subtotal * appliedVoucher.value) / 100,
          appliedVoucher.maxDiscount ?? Infinity,
        )
      : appliedVoucher.type === "FIXED_AMOUNT"
        ? appliedVoucher.value
        : 0
    : 0;

  const shippingFee =
    appliedVoucher?.type === "FREE_SHIPPING"
      ? 0
      : subtotal >= 2000000
        ? 0
        : 30000;
  const total = subtotal - discountAmount + shippingFee;

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim()) return;
    setApplyingVoucher(true);
    try {
      const voucher = await orderService.validateVoucher(voucherCode.trim(), subtotal);
      if (voucher.minOrderValue && subtotal < voucher.minOrderValue) {
        toast.error(
          t('cart.minOrderRequired', { amount: formatVND(voucher.minOrderValue) }),
        );
        return;
      }
      setAppliedVoucher(voucher);
      toast.success(t('cart.voucherApplied'));
    } catch {
      toast.error(t('cart.voucherInvalid'));
    } finally {
      setApplyingVoucher(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <Header />

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Page heading */}
        <div className="flex items-baseline justify-between mb-8">
          <h1 className="text-2xl font-light" style={{ fontFamily: "serif" }}>
            {t('cart.heading')}
          </h1>
          {items.length > 0 && (
            <span className="text-sm text-muted-foreground">
              {t('cart.itemCount', { count: items.reduce((s, i) => s + i.quantity, 0) })}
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
              {t('cart.empty')}
            </p>
            <Button
              variant="outline"
              className="rounded-none mt-6"
              asChild
            >
              <Link to="/danh-muc/cua-hang">{t('cart.continueShopping')}</Link>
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
                      {item.sku && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Mã: {item.sku}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {item.category}
                      </p>
                      {item.variantAttributes && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {Object.values(item.variantAttributes).join(" · ")}
                        </p>
                      )}
                      <p
                        className="text-sm mt-1 font-medium"
                        style={{ color: "#9CBCC9" }}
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
                            updateQuantity(item.productId, item.quantity - 1, item.variantId)
                          }
                          className="w-7 h-7 border border-border flex items-center justify-center text-sm hover:bg-muted/50 transition-colors"
                          aria-label={t('cart.decreaseQty')}
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-8 text-center text-sm font-medium">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            updateQuantity(item.productId, item.quantity + 1, item.variantId)
                          }
                          disabled={item.quantity >= item.maxStock}
                          className="w-7 h-7 border border-border flex items-center justify-center text-sm hover:bg-muted/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          aria-label={t('cart.increaseQty')}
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
                        onClick={() => removeItem(item.productId, item.variantId)}
                        className="text-xs text-muted-foreground underline hover:text-destructive transition-colors"
                      >
                        {t('cart.remove')}
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Continue shopping */}
              <div className="pt-2">
                <Button variant="outline" className="rounded-none" asChild>
                  <Link to="/danh-muc/cua-hang">{t('cart.continueShopping')}</Link>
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
                  {t('cart.orderSummary')}
                </h2>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t('cart.subtotal')}</span>
                    <span>{formatVND(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {t('cart.standardShipping')}
                    </span>
                    <span>
                      {shippingFee === 0 ? (
                        <span className="text-green-600">{t('cart.free')}</span>
                      ) : (
                        formatVND(shippingFee)
                      )}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('cart.discount')}</span>
                      <span className="text-green-600">
                        −{formatVND(discountAmount)}
                      </span>
                    </div>
                  )}
                </div>

                <Separator className="my-4" />

                {/* Voucher */}
                {appliedVoucher ? (
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-green-600 font-medium">
                      {t('cart.appliedCode', { code: appliedVoucher.code })}
                    </span>
                    <button
                      onClick={() => {
                        setAppliedVoucher(null);
                        setVoucherCode("");
                      }}
                      className="text-xs text-muted-foreground underline hover:text-destructive"
                    >
                      {t('cart.remove')}
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      value={voucherCode}
                      onChange={(e) => setVoucherCode(e.target.value)}
                      placeholder={t('cart.voucherPlaceholder')}
                      className="rounded-none flex-1 text-sm h-9"
                    />
                    <Button
                      variant="outline"
                      className="rounded-none h-9 px-3 text-sm"
                      onClick={handleApplyVoucher}
                      disabled={applyingVoucher}
                    >
                      {applyingVoucher ? t('cart.applying') : t('cart.applyVoucher')}
                    </Button>
                  </div>
                )}

                <Separator className="my-4" />

                {/* Total */}
                <div className="flex justify-between font-semibold">
                  <span>{t('cart.total')}</span>
                  <span className="text-lg">{formatVND(total)}</span>
                </div>

                {/* Checkout button */}
                <Button
                  size="lg"
                  className="w-full rounded-none mt-4 hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: "#9CBCC9", color: "#172D34" }}
                  onClick={() => navigate("/thanh-toan")}
                >
                  {t('cart.checkout')}
                </Button>

                <p className="text-xs text-muted-foreground text-center mt-3">
                  {t('cart.freeShippingNote')}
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
