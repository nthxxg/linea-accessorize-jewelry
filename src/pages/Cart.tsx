import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import ShoppingBagIcon from "lucide-react/dist/esm/icons/shopping-bag";
import Minus from "lucide-react/dist/esm/icons/minus";
import Plus from "lucide-react/dist/esm/icons/plus";
import Trash2 from "lucide-react/dist/esm/icons/trash-2";
import Tag from "lucide-react/dist/esm/icons/tag";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { formatVND } from "@/lib/utils";
import PriceDisplay from "@/components/product/PriceDisplay";
import { useCartStore, selectCartSubtotal } from "@/stores/cartStore";
import { runCartSelfHeal } from "@/lib/cartSelfHeal";
import { orderService } from "@/services/orderService";
import { toast } from "sonner";
import type { Voucher } from "@/types/api.types";

export default function CartPage() {
  const { t } = useTranslation("shop");
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotal = useCartStore(selectCartSubtotal);
  const navigate = useNavigate();

  const [voucherCode, setVoucherCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [applyingVoucher, setApplyingVoucher] = useState(false);

  // On mount, silently re-resolve any stale cart entries against the live backend
  useEffect(() => {
    runCartSelfHeal();
  }, []);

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
      const voucher = await orderService.validateVoucher(
        voucherCode.trim(),
        subtotal,
      );
      if (voucher.minOrderValue && subtotal < voucher.minOrderValue) {
        toast.error(
          t("cart.minOrderRequired", {
            amount: formatVND(voucher.minOrderValue),
          }),
        );
        return;
      }
      setAppliedVoucher(voucher);
      toast.success(t("cart.voucherApplied"));
    } catch {
      toast.error(t("cart.voucherInvalid"));
    } finally {
      setApplyingVoucher(false);
    }
  };

  const itemCount = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-[1400px] mx-auto px-6 py-12">
        {/* Page heading */}
        <div className="flex items-baseline justify-between mb-10">
          <h1 className="text-2xl md:text-3xl font-light tracking-wide" style={{ fontFamily: "serif" }}>
            {t("cart.heading")}
          </h1>
          {items.length > 0 && (
            <span className="text-sm text-muted-foreground font-light">
              {t("cart.itemCount", { count: itemCount })}
            </span>
          )}
        </div>

        {items.length === 0 ? (
          /* ── Empty state ── */
          <div className="py-24 text-center">
            <ShoppingBagIcon size={56} className="mx-auto text-muted-foreground/30" />
            <p className="text-xl font-light mt-6 text-foreground" style={{ fontFamily: "serif" }}>
              {t("cart.empty")}
            </p>
            <p className="text-sm text-muted-foreground mt-2 font-light">
              Tiếp tục mua sắm để thêm sản phẩm vào giỏ.
            </p>
            <Button variant="outline" className="rounded-none mt-8 px-8" asChild>
              <Link to="/danh-muc/cua-hang">{t("cart.continueShopping")}</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10">
            {/* ── Left: Cart items ── */}
            <div className="space-y-0 divide-y divide-border">
              {items.map((item) => {
                const unitPrice = item.discountPrice ?? item.price;
                const lineTotal = unitPrice * item.quantity;
                const itemKey = `${item.productId}-${item.variantId ?? ""}`;

                return (
                  <div key={itemKey} className="flex gap-5 py-6 first:pt-0">
                    {/* Image — portrait */}
                    <Link
                      to={`/san-pham/${item.slug}`}
                      className="w-24 shrink-0 overflow-hidden bg-muted/10"
                    >
                      <div className="aspect-[4/5]">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover hover:opacity-80 transition-opacity"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = "/placeholder.svg";
                          }}
                        />
                      </div>
                    </Link>

                    {/* Info */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] text-muted-foreground uppercase tracking-wider">
                          {item.category}
                        </p>
                        <Link
                          to={`/san-pham/${item.slug}`}
                          className="text-sm font-medium text-foreground leading-snug hover:underline line-clamp-2 block mt-0.5"
                        >
                          {item.name}
                        </Link>

                        {/* SKU */}
                        {item.sku && (
                          <p className="text-[11px] text-muted-foreground mt-1">
                            Mã: {item.sku}
                          </p>
                        )}

                        {/* Variant attributes */}
                        {item.variantAttributes &&
                          Object.keys(item.variantAttributes).length > 0 && (
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              {Object.entries(item.variantAttributes)
                                .map(([key, value]) => {
                                  const label =
                                    key === "Material"
                                      ? "Chất liệu"
                                      : key === "Size"
                                        ? "Size"
                                        : key;
                                  return `${label}: ${value}`;
                                })
                                .join(" · ")}
                            </p>
                          )}

                        {/* Unit price */}
                        <div className="mt-2">
                          <PriceDisplay
                            price={item.price}
                            discountPrice={item.discountPrice}
                            size="sm"
                            inline
                          />
                        </div>
                      </div>

                      {/* Bottom: qty + total + remove */}
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center gap-4">
                          {/* Quantity stepper */}
                          <div className="flex items-center border border-border">
                            <button
                              onClick={() =>
                                updateQuantity(item.productId, item.quantity - 1, item.variantId)
                              }
                              className="w-10 h-10 flex items-center justify-center hover:bg-muted/50 transition-colors"
                              aria-label={t("cart.decreaseQty")}
                            >
                              <Minus size={14} />
                            </button>
                            <span className="w-10 h-10 flex items-center justify-center text-sm font-medium border-l border-r border-border">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() =>
                                updateQuantity(item.productId, item.quantity + 1, item.variantId)
                              }
                              disabled={item.quantity >= item.maxStock}
                              className="w-10 h-10 flex items-center justify-center hover:bg-muted/50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                              aria-label={t("cart.increaseQty")}
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          {/* Remove */}
                          <button
                            onClick={() => removeItem(item.productId, item.variantId)}
                            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition-colors"
                          >
                            <Trash2 size={13} />
                            <span>{t("cart.remove")}</span>
                          </button>
                        </div>

                        {/* Line total */}
                        <span className="text-sm font-semibold text-foreground">
                          {formatVND(lineTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Continue shopping */}
              <div className="pt-6">
                <Button variant="outline" className="rounded-none" asChild>
                  <Link to="/danh-muc/cua-hang">{t("cart.continueShopping")}</Link>
                </Button>
              </div>
            </div>

            {/* ── Right: Order summary ── */}
            <div className="lg:sticky lg:top-8 lg:h-fit">
              <div className="border border-border p-6 bg-background">
                <h2
                  className="text-lg font-light mb-6 tracking-wide"
                  style={{ fontFamily: "serif" }}
                >
                  {t("cart.orderSummary")}
                </h2>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between font-light">
                    <span className="text-muted-foreground">{t("cart.subtotal")}</span>
                    <span className="text-foreground">{formatVND(subtotal)}</span>
                  </div>
                  <div className="flex justify-between font-light">
                    <span className="text-muted-foreground">{t("cart.standardShipping")}</span>
                    <span className="text-foreground">
                      {shippingFee === 0 ? (
                        <span className="text-green-600">{t("cart.free")}</span>
                      ) : (
                        formatVND(shippingFee)
                      )}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between font-light">
                      <span className="text-muted-foreground">{t("cart.discount")}</span>
                      <span className="text-green-600">−{formatVND(discountAmount)}</span>
                    </div>
                  )}
                </div>

                <Separator className="my-5" />

                {/* Voucher */}
                {appliedVoucher ? (
                  <div className="flex items-center justify-between text-sm mb-4">
                    <span className="text-green-600 font-medium flex items-center gap-1.5">
                      <Tag size={13} />
                      {t("cart.appliedCode", { code: appliedVoucher.code })}
                    </span>
                    <button
                      onClick={() => {
                        setAppliedVoucher(null);
                        setVoucherCode("");
                      }}
                      className="text-xs text-muted-foreground underline hover:text-destructive"
                    >
                      {t("cart.remove")}
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2 mb-4">
                    <Input
                      value={voucherCode}
                      onChange={(e) => setVoucherCode(e.target.value)}
                      placeholder={t("cart.voucherPlaceholder")}
                      className="rounded-none flex-1 text-sm h-10"
                      onKeyDown={(e) => e.key === "Enter" && handleApplyVoucher()}
                    />
                    <Button
                      variant="outline"
                      className="rounded-none h-10 px-4 text-sm"
                      onClick={handleApplyVoucher}
                      disabled={applyingVoucher}
                    >
                      {applyingVoucher ? t("cart.applying") : t("cart.applyVoucher")}
                    </Button>
                  </div>
                )}

                <Separator className="my-5" />

                {/* Total */}
                <div className="flex justify-between items-center">
                  <span className="font-medium text-foreground">{t("cart.total")}</span>
                  <span className="text-lg font-semibold text-foreground">{formatVND(total)}</span>
                </div>

                {/* Checkout button */}
                <Button
                  size="lg"
                  className="w-full rounded-none mt-5 h-12"
                  onClick={() => navigate("/thanh-toan")}
                >
                  {t("cart.checkout")}
                </Button>

                <p className="text-xs text-muted-foreground text-center mt-3 font-light">
                  {t("cart.freeShippingNote")}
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
