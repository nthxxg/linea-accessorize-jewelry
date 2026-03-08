import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";

interface WishlistItem {
  id: string;
  productId: string;
  name: string;
  brand: string;
  price: number;
  imageUrl: string;
  stock: number;
}

const MOCK_WISHLIST: WishlistItem[] = [
  {
    id: "w1",
    productId: "p1",
    name: "Pantheon Statement Earrings",
    brand: "Linea",
    price: 2_850_000,
    imageUrl: "/src/assets/organic-earring.png",
    stock: 5,
  },
  {
    id: "w2",
    productId: "p2",
    name: "Eclipse Pendant Necklace",
    brand: "Aurelius",
    price: 4_200_000,
    imageUrl: "/src/assets/eclipse.jpg",
    stock: 0,
  },
  {
    id: "w3",
    productId: "p3",
    name: "Halo Diamond Ring",
    brand: "Lumière",
    price: 6_500_000,
    imageUrl: "/src/assets/halo.jpg",
    stock: 3,
  },
  {
    id: "w4",
    productId: "p4",
    name: "Circular Chain Bracelet",
    brand: "Linea",
    price: 1_980_000,
    imageUrl: "/src/assets/circular-collection.png",
    stock: 2,
  },
  {
    id: "w5",
    productId: "p5",
    name: "Oblique Gold Bangle",
    brand: "Soleil",
    price: 3_450_000,
    imageUrl: "/src/assets/oblique.jpg",
    stock: 0,
  },
  {
    id: "w6",
    productId: "p6",
    name: "Shadowline Cuff",
    brand: "Aurelius",
    price: 2_200_000,
    imageUrl: "/src/assets/shadowline.jpg",
    stock: 8,
  },
  {
    id: "w7",
    productId: "p7",
    name: "Link Chain Bracelet",
    brand: "Linea",
    price: 1_650_000,
    imageUrl: "/src/assets/link-bracelet.png",
    stock: 1,
  },
  {
    id: "w8",
    productId: "p8",
    name: "Lintel Geometric Ring",
    brand: "Lumière",
    price: 3_100_000,
    imageUrl: "/src/assets/lintel.jpg",
    stock: 4,
  },
];

const formatPrice = (price: number) =>
  `₫${price.toLocaleString("vi-VN")}`;

export default function Wishlist() {
  const navigate = useNavigate();
  const [items, setItems] = useState<WishlistItem[]>(MOCK_WISHLIST);
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set());
  const [addedToCart, setAddedToCart] = useState<Set<string>>(new Set());

  const handleRemove = useCallback((id: string) => {
    setRemovingIds((prev) => new Set(prev).add(id));
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
      setRemovingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 300);
  }, []);

  const handleAddToCart = useCallback((id: string) => {
    setAddedToCart((prev) => new Set(prev).add(id));
    setTimeout(() => {
      setAddedToCart((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 2000);
  }, []);

  return (
    <div className="min-h-screen bg-[hsl(var(--background))]">
      <Header />

      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* Page header */}
        <div className="flex items-baseline gap-3 mb-10">
          <h1 className="font-serif text-3xl text-foreground">My Wishlist</h1>
          <Badge
            variant="secondary"
            className="text-muted-foreground font-light text-sm"
          >
            {items.length} {items.length === 1 ? "item" : "items"}
          </Badge>
        </div>

        {/* Empty state */}
        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-28 text-center gap-4">
            <div className="rounded-full bg-muted p-6">
              <Heart
                size={48}
                className="text-muted-foreground"
                strokeWidth={1.5}
              />
            </div>
            <h2 className="font-serif text-xl text-foreground mt-2">
              Your wishlist is empty
            </h2>
            <p className="text-muted-foreground text-sm">
              Start adding items you love
            </p>
            <Button
              onClick={() => navigate("/category/rings")}
              className="mt-2 h-11 px-8 bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))] hover:bg-[hsl(var(--gold))]/90 rounded-none font-light"
            >
              Browse Products
            </Button>
          </div>
        )}

        {/* Product grid */}
        {items.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 lg:gap-6">
            {items.map((item) => {
              const isRemoving = removingIds.has(item.id);
              const isAdded = addedToCart.has(item.id);
              const outOfStock = item.stock === 0;

              return (
                <div
                  key={item.id}
                  className={cn(
                    "transition-all duration-300 ease-out",
                    isRemoving && "opacity-0 scale-95 pointer-events-none"
                  )}
                >
                  {/* Image */}
                  <div className="relative aspect-square rounded-xl overflow-hidden bg-muted">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />

                    {/* Out of stock overlay */}
                    {outOfStock && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-xl">
                        <Badge className="bg-white text-foreground font-light text-xs px-3 py-1 rounded-full">
                          Out of Stock
                        </Badge>
                      </div>
                    )}

                    {/* Heart remove button */}
                    <button
                      onClick={() => handleRemove(item.id)}
                      className="absolute top-2 right-2 h-8 w-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:scale-110 transition-transform duration-150"
                      aria-label="Remove from wishlist"
                    >
                      <Heart
                        size={15}
                        fill="hsl(var(--gold))"
                        color="hsl(var(--gold))"
                      />
                    </button>
                  </div>

                  {/* Product info */}
                  <div className="mt-3 space-y-0.5">
                    <p className="text-xs text-muted-foreground font-light tracking-wide uppercase">
                      {item.brand}
                    </p>
                    <p className="text-sm font-medium text-foreground line-clamp-2 leading-snug">
                      {item.name}
                    </p>
                    <p className="text-sm font-light text-[hsl(var(--gold))]">
                      {formatPrice(item.price)}
                    </p>
                  </div>

                  {/* Add to cart button */}
                  <Button
                    onClick={() => !outOfStock && handleAddToCart(item.id)}
                    disabled={outOfStock}
                    className={cn(
                      "w-full mt-3 h-10 rounded-none font-light text-sm transition-all duration-200",
                      isAdded
                        ? "bg-foreground text-background"
                        : outOfStock
                        ? "bg-muted text-muted-foreground cursor-not-allowed"
                        : "bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))] hover:bg-[hsl(var(--gold))]/90"
                    )}
                  >
                    {isAdded ? (
                      <span className="flex items-center gap-1.5">
                        <ShoppingBag size={14} />
                        Added ✓
                      </span>
                    ) : outOfStock ? (
                      "Out of Stock"
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <ShoppingBag size={14} />
                        Add to Cart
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
