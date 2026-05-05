import { useMemo, useState } from "react";
import { RefreshCw, Loader2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useQueries } from "@tanstack/react-query";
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
import { productService } from "@/services/productService";
import type { Product } from "@/types/api.types";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ReorderItem {
  productId: string;
  productSlug: string | null;          // snapshot at order time
  variantId: string | null;            // snapshot at order time (used to validate)
  variantAttributes: string | null;    // JSON snapshot, e.g. '{"Size":"7","Material":"Rose Gold"}'
  productName: string;                 // snapshot — used to detect rename
  imageUrl: string;                    // snapshot — fallback if live image missing
  quantity: number;
  price: number;
  discountPrice?: number;
}

export interface ReorderButtonProps {
  orderId: string;
  orderNumber: string;
  items: ReorderItem[];
  onReorder?: (items: ReorderItem[]) => void;
}

type ItemStatus =
  | "loading"
  | "available"          // OK — name unchanged, variant matches, in stock
  | "renamed"            // OK to add but name has changed since order time
  | "variantUnavailable" // product has variants but snapshot variantId no longer active
  | "outOfStock"         // variant/product exists but not enough stock
  | "unavailable";       // product 404 / inactive / soft-deleted

interface ResolvedItem {
  snapshot: ReorderItem;
  live: Product | null;
  status: ItemStatus;
  /** Best matching active variant for this item, if any. */
  matchedVariant: Product["variants"] extends (infer V)[] | undefined ? V | null : null;
}

// Parse the JSON variantAttributes from order snapshot into a flat record.
function parseAttributes(json: string | null): Record<string, string> | null {
  if (!json) return null;
  try {
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed === "object") {
      return parsed as Record<string, string>;
    }
  } catch {
    /* ignore */
  }
  return null;
}

// Format variant attributes for inline display: "54 · Rose Gold"
function formatAttributes(json: string | null): string {
  const obj = parseAttributes(json);
  if (!obj) return "";
  return Object.values(obj).filter(Boolean).join(" · ");
}

// ── Component ─────────────────────────────────────────────────────────────────

export function ReorderButton({ orderId: _orderId, orderNumber: _orderNumber, items, onReorder }: ReorderButtonProps) {
  const [open, setOpen] = useState(false);
  const addItem = useCartStore((s) => s.addItem);

  // Fetch live product data in parallel only when dialog is open (avoids load on order list render)
  const queries = useQueries({
    queries: items.map((item) => ({
      queryKey: ["product", "by-id", item.productId],
      queryFn: () => productService.getProductById(item.productId),
      enabled: open,
      retry: false,
      staleTime: 30_000,
    })),
  });

  const isFetching = open && queries.some((q) => q.isLoading);

  const resolved: ResolvedItem[] = useMemo(() => {
    return items.map((snapshot, idx) => {
      const q = queries[idx];
      if (!q || q.isLoading) {
        return { snapshot, live: null, status: "loading" as ItemStatus, matchedVariant: null };
      }
      if (q.isError || !q.data) {
        return { snapshot, live: null, status: "unavailable" as ItemStatus, matchedVariant: null };
      }
      const live = q.data;

      // If product has variants, we need the snapshot variantId to still match an active one.
      let matchedVariant: Product["variants"] extends (infer V)[] | undefined ? V | null : null = null;
      if (live.hasVariants) {
        if (!snapshot.variantId) {
          // Order item missing variantId — historical bad data. Treat as variant-unavailable.
          return { snapshot, live, status: "variantUnavailable", matchedVariant: null };
        }
        const found = live.variants?.find((v) => v.id === snapshot.variantId && v.isActive);
        if (!found) {
          return { snapshot, live, status: "variantUnavailable", matchedVariant: null };
        }
        matchedVariant = found as typeof matchedVariant;
      }

      const availableStock = live.hasVariants
        ? matchedVariant?.stockQuantity ?? 0
        : live.stockQuantity;
      if (availableStock < snapshot.quantity) {
        return { snapshot, live, status: "outOfStock", matchedVariant };
      }

      const renamed = live.name !== snapshot.productName;
      return {
        snapshot,
        live,
        status: renamed ? "renamed" : "available",
        matchedVariant,
      };
    });
  }, [items, queries]);

  const usableItems = resolved.filter((r) => r.status === "available" || r.status === "renamed");
  const needsReviewCount = resolved.filter((r) => r.status !== "available" && r.status !== "loading").length;
  const allUnavailable = !isFetching && usableItems.length === 0;

  function handleReorder() {
    let added = 0;
    for (const r of usableItems) {
      if (!r.live) continue;
      const live = r.live;
      const matched = r.matchedVariant;
      const primaryImage = live.images?.find((img) => img.isPrimary)?.url ?? live.images?.[0]?.url;

      addItem(
        {
          productId: live.id,
          variantId: r.snapshot.variantId ?? null,
          name: live.name,
          slug: live.slug,
          sku: matched?.sku ?? live.sku ?? null,
          price: matched?.price ?? live.price,
          discountPrice: matched?.discountPrice ?? live.discountPrice ?? null,
          image: primaryImage ?? r.snapshot.imageUrl ?? "/placeholder.svg",
          category: live.category?.slug ?? "jewelry",
          maxStock: live.hasVariants ? matched?.stockQuantity ?? 0 : live.stockQuantity,
          variantAttributes: parseAttributes(r.snapshot.variantAttributes),
        },
        r.snapshot.quantity,
      );
      added += 1;
    }

    toast.success(`Đã thêm ${added} sản phẩm vào giỏ hàng`, { icon: <ShoppingCart size={16} /> });
    setOpen(false);
    onReorder?.(usableItems.map((r) => r.snapshot));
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
              Đang kiểm tra tình trạng các sản phẩm hiện tại để cập nhật vào giỏ hàng:
            </AlertDialogDescription>
          </AlertDialogHeader>

          {/* Items list */}
          <ScrollArea className="max-h-[320px] -mx-1 px-1">
            <div className="divide-y divide-border">
              {resolved.map((r) => (
                <ResolvedRow key={r.snapshot.productId + (r.snapshot.variantId ?? "")} resolved={r} />
              ))}
            </div>
          </ScrollArea>

          {/* Summary */}
          <div className="text-sm text-muted-foreground pt-1 min-h-[1.5rem]">
            {isFetching ? (
              <span className="flex items-center gap-1.5">
                <Loader2 size={12} className="animate-spin" />
                Đang kiểm tra…
              </span>
            ) : usableItems.length === items.length ? (
              <span>Tất cả sản phẩm sẵn sàng đặt lại</span>
            ) : usableItems.length > 0 ? (
              <span>
                {usableItems.length} sản phẩm sẵn sàng, {needsReviewCount} sản phẩm cần xem lại
              </span>
            ) : (
              <span className="text-destructive">Không có sản phẩm nào sẵn sàng để đặt lại</span>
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
              disabled={allUnavailable || isFetching}
              onClick={handleReorder}
              style={{
                background: "hsl(var(--primary))",
                color: "hsl(var(--primary-foreground))",
              }}
            >
              {isFetching ? (
                <>
                  <Loader2 size={14} className="animate-spin mr-1.5" />
                  Đang kiểm tra…
                </>
              ) : allUnavailable ? (
                "Không thể đặt lại"
              ) : usableItems.length < items.length ? (
                `Tiếp tục với ${usableItems.length} sản phẩm`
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

// ── Row presentation ──────────────────────────────────────────────────────────

function ResolvedRow({ resolved }: { resolved: ResolvedItem }) {
  const { snapshot, live, status } = resolved;
  const liveName = live?.name ?? snapshot.productName;
  const variantText = formatAttributes(snapshot.variantAttributes);
  const isRowDimmed = status === "outOfStock" || status === "variantUnavailable" || status === "unavailable";

  return (
    <div className={`flex items-center gap-3 py-3 ${isRowDimmed ? "opacity-50" : ""}`}>
      <img
        src={live?.images?.find((img) => img.isPrimary)?.url ?? live?.images?.[0]?.url ?? snapshot.imageUrl}
        alt={liveName}
        className="h-12 w-12 rounded-lg object-cover shrink-0 bg-muted"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = "/placeholder.svg";
        }}
      />
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium text-foreground truncate ${isRowDimmed ? "line-through" : ""}`}>
          {liveName}
        </p>
        {status === "renamed" && (
          <p className="text-[11px] text-amber-600 mt-0.5 truncate">
            Tên cũ: {snapshot.productName}
          </p>
        )}
        {variantText && (
          <p className="text-xs text-muted-foreground mt-0.5">{variantText}</p>
        )}
      </div>
      <div className="shrink-0 flex flex-col items-end gap-1">
        <StatusBadge status={status} />
        {(status === "available" || status === "renamed") && (
          <span className="text-xs text-muted-foreground">× {snapshot.quantity}</span>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: ItemStatus }) {
  switch (status) {
    case "loading":
      return (
        <Badge variant="outline" className="text-muted-foreground text-[10px] gap-1">
          <Loader2 size={10} className="animate-spin" />
          Đang kiểm tra
        </Badge>
      );
    case "available":
      return (
        <Badge variant="outline" className="text-emerald-700 border-emerald-300 text-[10px]">
          Có sẵn
        </Badge>
      );
    case "renamed":
      return (
        <Badge variant="outline" className="text-amber-700 border-amber-400 text-[10px]">
          Đã đổi tên
        </Badge>
      );
    case "variantUnavailable":
      return (
        <Badge variant="outline" className="text-destructive border-destructive/40 text-[10px]">
          Biến thể không còn
        </Badge>
      );
    case "outOfStock":
      return (
        <Badge variant="outline" className="text-destructive border-destructive/40 text-[10px]">
          Hết hàng
        </Badge>
      );
    case "unavailable":
      return (
        <Badge variant="outline" className="text-destructive border-destructive/40 text-[10px]">
          Không còn bán
        </Badge>
      );
  }
}

export default ReorderButton;
