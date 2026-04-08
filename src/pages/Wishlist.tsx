import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Heart from "lucide-react/dist/esm/icons/heart";
import ShoppingBag from "lucide-react/dist/esm/icons/shopping-bag";
import { cn, formatVND } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { useWishlist, useRemoveFromWishlist } from "@/hooks/useWishlistQueries";
import { useCartStore } from "@/stores/cartStore";
import { toast } from "sonner";

function getPrimaryImage(images: { url: string; isPrimary: boolean }[]): string {
  const primary = images.find((img) => img.isPrimary);
  return primary?.url ?? images[0]?.url ?? "/placeholder.svg";
}

function WishlistSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-5 lg:gap-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i}>
          <Skeleton className="aspect-square w-full rounded-xl" />
          <Skeleton className="h-3 w-16 mt-3" />
          <Skeleton className="h-4 w-32 mt-1" />
          <Skeleton className="h-4 w-20 mt-1" />
          <Skeleton className="h-10 w-full mt-3" />
        </div>
      ))}
    </div>
  );
}

export default function Wishlist() {
  const navigate = useNavigate();
  const { data: items, isLoading } = useWishlist();
  const removeFromWishlist = useRemoveFromWishlist();
  const addItem = useCartStore((state) => state.addItem);

  const handleRemove = useCallback((productId: string) => {
    removeFromWishlist.mutate(productId);
  }, [removeFromWishlist]);

  const handleAddToCart = useCallback((item: NonNullable<typeof items>[number]) => {
    const product = item.product;

    // For variant products, navigate to product page for variant selection
    if (product.hasVariants) {
      window.location.href = `/san-pham/${product.slug}`;
      return;
    }

    const imageUrl = getPrimaryImage(product.images);
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      sku: product.sku ?? null,
      price: product.price,
      discountPrice: product.discountPrice,
      image: imageUrl,
      category: product.category.name,
      maxStock: product.stockQuantity,
    });
    toast.success("Đã thêm vào giỏ", {
      description: `${product.name} đã được thêm vào giỏ hàng.`,
    });
  }, [addItem]);

  const count = items?.length ?? 0;

  return (
    <div className="min-h-screen bg-[hsl(var(--background))]">
      <Header />

      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* Page header */}
        <div className="flex items-baseline gap-3 mb-10">
          <h1 className="font-serif text-3xl text-foreground">Danh sách yêu thích</h1>
          <Badge
            variant="secondary"
            className="text-muted-foreground font-light text-sm"
          >
            {count} sản phẩm
          </Badge>
        </div>

        {isLoading ? (
          <WishlistSkeleton />
        ) : count === 0 ? (
          <div className="flex flex-col items-center justify-center py-28 text-center gap-4">
            <div className="rounded-full bg-muted p-6">
              <Heart
                size={48}
                className="text-muted-foreground"
                strokeWidth={1.5}
              />
            </div>
            <h2 className="font-serif text-xl text-foreground mt-2">
              Danh sách yêu thích đang trống
            </h2>
            <p className="text-muted-foreground text-sm">
              Hãy bắt đầu thêm những sản phẩm bạn yêu thích
            </p>
            <Button
              onClick={() => navigate("/danh-muc/nhan")}
              className="mt-2 h-11 px-8 bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90 rounded-none font-light"
            >
              Khám phá sản phẩm
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 lg:gap-6">
            {items!.map((item) => {
              const product = item.product;
              const outOfStock = product.stockQuantity === 0;
              const imageUrl = getPrimaryImage(product.images);
              const displayPrice = product.discountPrice ?? product.price;

              return (
                <div key={item.id}>
                  {/* Image */}
                  <div
                    className="relative aspect-square rounded-xl overflow-hidden bg-muted cursor-pointer"
                    onClick={() => navigate(`/san-pham/${product.slug}`)}
                  >
                    <img
                      src={imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />

                    {outOfStock && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-xl">
                        <Badge className="bg-white text-foreground font-light text-xs px-3 py-1 rounded-full">
                          Hết hàng
                        </Badge>
                      </div>
                    )}

                    <button
                      onClick={(e) => { e.stopPropagation(); handleRemove(product.id); }}
                      className="absolute top-2 right-2 h-8 w-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:scale-110 transition-transform duration-150"
                      aria-label="Xóa khỏi danh sách yêu thích"
                    >
                      <Heart
                        size={15}
                        fill="hsl(var(--brand))"
                        color="hsl(var(--brand))"
                      />
                    </button>
                  </div>

                  {/* Product info */}
                  <div className="mt-3 space-y-0.5">
                    <p className="text-xs text-muted-foreground font-light tracking-wide uppercase">
                      {product.category.name}
                    </p>
                    <p className="text-sm font-medium text-foreground line-clamp-2 leading-snug">
                      {product.name}
                    </p>
                    <p className="text-sm font-light text-[hsl(var(--brand))]">
                      {formatVND(displayPrice)}
                    </p>
                  </div>

                  {/* Add to cart */}
                  <Button
                    onClick={() => !outOfStock && handleAddToCart(item)}
                    disabled={outOfStock}
                    className={cn(
                      "w-full mt-3 h-10 rounded-none font-light text-sm transition-all duration-200",
                      outOfStock
                        ? "bg-muted text-muted-foreground cursor-not-allowed"
                        : "bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90",
                    )}
                  >
                    {outOfStock ? (
                      "Hết hàng"
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <ShoppingBag size={14} />
                        Thêm vào giỏ
                      </span>
                    )}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
