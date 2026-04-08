import { useState } from "react";
import { RefreshCw, Loader2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCartStore } from "@/stores/cartStore";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ReorderItem {
  productId: string;
  productName: string;
  variant?: string;
  imageUrl: string;
  quantity: number;
  price: number;
  discountPrice?: number;
  maxStock: number; // 0 = out of stock
}

export interface ReorderButtonProps {
  orderId: string;
  orderNumber: string;
  items: ReorderItem[];
  onReorder?: (items: ReorderItem[]) => void;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function ReorderButton({ orderId: _orderId, orderNumber: _orderNumber, items, onReorder }: ReorderButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const addItem = useCartStore((s) => s.addItem);

  const availableItems = items.filter((i) => i.maxStock > 0);
  const allUnavailable = availableItems.length === 0;

  async function handleReorder() {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));

    availableItems.forEach((item) => {
      addItem(
        {
          productId: item.productId,
          name: item.productName,
          slug: item.productId,
          sku: null,
          price: item.price,
          discountPrice: item.discountPrice ?? null,
          image: item.imageUrl,
          category: "jewelry",
          maxStock: item.maxStock,
        },
        item.quantity,
      );
    });

    toast.success(
      `Đã thêm ${availableItems.length} sản phẩm vào giỏ hàng`,
      { icon: <ShoppingCart size={16} /> },
    );

    setLoading(false);
    setOpen(false);
    onReorder?.(availableItems);
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5 border-[hsl(var(--primary))] text-[hsl(var(--primary))] hover:bg-[hsl(var(--primary))] hover:text-[hsl(var(--primary-foreground))] transition-colors"
        onClick={() => setOpen(true)}
      >
        <RefreshCw size={14} />
        Đặt lại
      </Button>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="max-w-[480px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-normal text-xl">
              Đặt lại sản phẩm
            </AlertDialogTitle>
            <AlertDialogDescription>
              Các sản phẩm sau sẽ được thêm vào giỏ hàng:
            </AlertDialogDescription>
          </AlertDialogHeader>

          {/* Items list */}
          <ScrollArea className="max-h-[300px] -mx-1 px-1">
            <div className="divide-y divide-border">
              {items.map((item) => {
                const unavailable = item.maxStock === 0;
                return (
                  <div
                    key={item.productId}
                    className={`flex items-center gap-3 py-3 ${unavailable ? "opacity-50" : ""}`}
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="h-12 w-12 rounded-lg object-cover shrink-0 bg-muted"
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium text-foreground truncate ${
                          unavailable ? "line-through" : ""
                        }`}
                      >
                        {item.productName}
                      </p>
                      {item.variant && (
                        <p className="text-xs text-muted-foreground mt-0.5">{item.variant}</p>
                      )}
                    </div>
                    <div className="shrink-0">
                      {unavailable ? (
                        <Badge
                          variant="outline"
                          className="text-destructive border-destructive/40 text-xs"
                        >
                          Hết hàng
                        </Badge>
                      ) : (
                        <span className="text-sm text-muted-foreground">× {item.quantity}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>

          {/* Summary */}
          <div className="text-sm text-muted-foreground pt-1">
            <span>
              {availableItems.length} / {items.length} sản phẩm có sẵn
            </span>
            {availableItems.length < items.length && availableItems.length > 0 && (
              <p className="text-amber-600 text-xs mt-1">
                Sản phẩm hết hàng sẽ được bỏ qua
              </p>
            )}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="outline" size="sm">
                Hủy
              </Button>
            </AlertDialogCancel>
            <Button
              size="sm"
              disabled={allUnavailable || loading}
              onClick={handleReorder}
              style={{
                background: "hsl(var(--primary))",
                color: "hsl(var(--primary-foreground))",
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin mr-1.5" />
                  Đang thêm…
                </>
              ) : allUnavailable ? (
                "Tất cả sản phẩm hết hàng"
              ) : (
                "Thêm vào giỏ"
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default ReorderButton;
