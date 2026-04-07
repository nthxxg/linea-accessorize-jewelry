import X from "lucide-react/dist/esm/icons/x";
import Minus from "lucide-react/dist/esm/icons/minus";
import Plus from "lucide-react/dist/esm/icons/plus";
import Trash2 from "lucide-react/dist/esm/icons/trash-2";
import ShoppingBag_Icon from "lucide-react/dist/esm/icons/shopping-bag";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import type { CartItem } from "@/types/api.types";
import { formatVND } from "@/lib/utils";

interface ShoppingBagProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  totalItems: number;
  updateQuantity: (productId: string, quantity: number, variantId?: string | null) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  onViewFavorites?: () => void;
}

const ShoppingBag = ({
  isOpen,
  onClose,
  cartItems,
  totalItems,
  updateQuantity,
  removeItem,
  onViewFavorites,
}: ShoppingBagProps) => {
  if (!isOpen) return null;

  const subtotal = cartItems.reduce((sum, item) => {
    const price = item.discountPrice ?? item.price;
    return sum + price * item.quantity;
  }, 0);

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
      />

      {/* Off-canvas panel */}
      <div className="absolute inset-y-0 right-0 w-full sm:w-[420px] bg-background border-l border-border animate-slide-in-right flex flex-col">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
          <h2 className="text-lg font-light text-foreground">
            Giỏ Hàng
            {totalItems > 0 && (
              <span className="text-sm text-muted-foreground ml-2">({totalItems})</span>
            )}
          </h2>
          <button
            onClick={onClose}
            className="p-2 -mr-2 text-foreground hover:text-muted-foreground transition-colors"
            aria-label="Đóng giỏ hàng"
          >
            <X size={20} />
          </button>
        </div>

        {/* ── Mobile favorites toggle ── */}
        {onViewFavorites && (
          <div className="md:hidden px-6 py-4 border-b border-border shrink-0">
            <button
              onClick={onViewFavorites}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 border border-border text-sm font-light text-foreground hover:border-foreground transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
              </svg>
              Xem Yêu Thích
            </button>
          </div>
        )}

        {/* ── Content ── */}
        {cartItems.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 gap-4">
            <ShoppingBag_Icon size={48} className="text-muted-foreground/40" />
            <div className="text-center">
              <p className="text-sm text-foreground font-light">Giỏ hàng trống</p>
              <p className="text-xs text-muted-foreground mt-1">
                Tiếp tục mua sắm để thêm sản phẩm vào giỏ.
              </p>
            </div>
            <Button
              variant="outline"
              className="rounded-none mt-2"
              onClick={onClose}
              asChild
            >
              <Link to="/danh-muc/cua-hang">Tiếp tục mua sắm</Link>
            </Button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* ── Scrollable item list ── */}
            <div className="flex-1 overflow-y-auto">
              <div className="divide-y divide-border">
                {cartItems.map((item) => {
                  const unitPrice = item.discountPrice ?? item.price;
                  const lineTotal = unitPrice * item.quantity;
                  const itemKey = `${item.productId}-${item.variantId ?? ''}`;

                  return (
                    <div key={itemKey} className="px-6 py-4">
                      <div className="flex gap-4">
                        {/* Image — clickable link */}
                        <Link
                          to={`/san-pham/${item.slug}`}
                          onClick={onClose}
                          className="w-[88px] h-[88px] shrink-0 bg-muted/10 overflow-hidden"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover hover:opacity-80 transition-opacity"
                          />
                        </Link>

                        {/* Info block */}
                        <div className="flex-1 min-w-0">
                          {/* Top row: name + remove */}
                          <div className="flex justify-between items-start gap-2">
                            <div className="min-w-0">
                              <p className="text-xs text-muted-foreground">{item.category}</p>
                              <Link
                                to={`/san-pham/${item.slug}`}
                                onClick={onClose}
                                className="text-sm font-medium text-foreground leading-snug hover:underline line-clamp-2 block"
                              >
                                {item.name}
                              </Link>
                            </div>
                            <button
                              onClick={() => removeItem(item.productId, item.variantId)}
                              className="shrink-0 p-1 text-muted-foreground hover:text-destructive transition-colors"
                              aria-label="Xóa sản phẩm"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>

                          {/* SKU */}
                          {item.sku && (
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              Mã: {item.sku}
                            </p>
                          )}

                          {/* Variant attributes (material / size) */}
                          {item.variantAttributes && Object.keys(item.variantAttributes).length > 0 && (
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              {Object.entries(item.variantAttributes)
                                .map(([key, value]) => {
                                  const label = key === "Material" ? "Chất liệu" : key === "Size" ? "Size" : key;
                                  return `${label}: ${value}`;
                                })
                                .join(" · ")}
                            </p>
                          )}

                          {/* Bottom row: qty controls + line total */}
                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center border border-border">
                              <button
                                onClick={() => updateQuantity(item.productId, item.quantity - 1, item.variantId)}
                                className="w-8 h-8 flex items-center justify-center hover:bg-muted/50 transition-colors"
                                aria-label="Giảm số lượng"
                              >
                                <Minus size={13} />
                              </button>
                              <span className="w-9 h-8 flex items-center justify-center text-sm font-medium border-l border-r border-border">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateQuantity(item.productId, item.quantity + 1, item.variantId)}
                                disabled={item.quantity >= item.maxStock}
                                className="w-8 h-8 flex items-center justify-center hover:bg-muted/50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                aria-label="Tăng số lượng"
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                            <span className="text-sm font-semibold text-foreground">
                              {formatVND(lineTotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Fixed footer ── */}
            <div className="border-t border-border px-6 py-4 shrink-0 space-y-3 bg-background">
              <div className="flex justify-between items-center">
                <span className="text-sm font-light text-foreground">Tạm tính</span>
                <span className="text-base font-semibold text-foreground">{formatVND(subtotal)}</span>
              </div>

              <p className="text-xs text-muted-foreground">
                Phí vận chuyển và thuế được tính khi thanh toán
              </p>

              <Button
                asChild
                className="w-full rounded-none h-11"
                onClick={onClose}
              >
                <Link to="/thanh-toan">
                  Tiến hành thanh toán
                </Link>
              </Button>

              <Button
                variant="outline"
                className="w-full rounded-none h-10"
                onClick={onClose}
                asChild
              >
                <Link to="/danh-muc/cua-hang">
                  Tiếp tục mua sắm
                </Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShoppingBag;
