import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator
} from "@/components/ui/breadcrumb";
import Minus from "lucide-react/dist/esm/icons/minus";
import Plus from "lucide-react/dist/esm/icons/plus";
import Ruler from "lucide-react/dist/esm/icons/ruler";
import Sparkles from "lucide-react/dist/esm/icons/sparkles";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cartStore";
import { toast } from "sonner";
import SizeChartDialog from "./SizeChartDialog";
import type { Product } from "@/types/api.types";

function formatPrice(price: number) {
  return `₫${price.toLocaleString("en-US")}`;
}

const METAL_OPTIONS = [
  { value: "vang-14k", label: "Vàng 14K", color: "#D4AF37" },
  { value: "vang-trang-14k", label: "Vàng trắng 14K", color: "#C0C0C0" },
  { value: "vang-hong-14k", label: "Vàng hồng 14K", color: "#B76E79" },
] as const;

function getSizesForCategory(slug: string | undefined): string[] {
  if (!slug) return [];
  if (slug.includes("nhan") || slug.includes("ring")) {
    return ["3", "3.5", "4", "4.5", "5", "5.5", "6", "6.5", "7", "7.5", "8", "8.5", "9"];
  }
  if (slug.includes("vong") || slug.includes("bracelet")) {
    return ["6.5\"", "7\"", "7.5\"", "8\""];
  }
  if (slug.includes("day-chuyen") || slug.includes("necklace")) {
    return ["16\"", "18\"", "20\"", "24\""];
  }
  return [];
}

function getDefaultTab(slug: string | undefined): "nhan" | "vong-tay" | "day-chuyen" {
  if (!slug) return "nhan";
  if (slug.includes("vong") || slug.includes("bracelet")) return "vong-tay";
  if (slug.includes("day-chuyen") || slug.includes("necklace")) return "day-chuyen";
  return "nhan";
}

function isBraceletCategory(slug: string | undefined): boolean {
  if (!slug) return false;
  return slug.includes("vong") || slug.includes("bracelet");
}

interface ProductInfoProps {
  product: Product;
}

const ProductInfo = ({ product }: ProductInfoProps) => {
  const [quantity, setQuantity] = useState(1);
  const [selectedMetal, setSelectedMetal] = useState(METAL_OPTIONS[0].value);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [sizingKitConfirmed, setSizingKitConfirmed] = useState<boolean | null>(null);
  const [isSizeChartOpen, setIsSizeChartOpen] = useState(false);
  const addItem = useCartStore((state) => state.addItem);

  const displayPrice = product.discountPrice ?? product.price;
  const hasDiscount = product.discountPrice != null && product.discountPrice < product.price;
  const outOfStock = product.stockQuantity <= 0;
  const categorySlug = product.category?.slug;
  const sizes = getSizesForCategory(categorySlug);
  const showBraceletKit = isBraceletCategory(categorySlug);

  const handleAddToBag = () => {
    const primaryImage = product.images?.find((img) => img.isPrimary);
    const imageUrl = primaryImage?.url ?? product.images?.[0]?.url ?? "/placeholder.svg";

    addItem(
      {
        productId: product.id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        discountPrice: product.discountPrice,
        image: imageUrl,
        category: product.category?.name ?? "",
        maxStock: product.stockQuantity,
      },
      quantity,
    );
    toast.success("Đã thêm vào giỏ", {
      description: `${quantity}x ${product.name} đã được thêm vào giỏ hàng của bạn.`,
    });
  };

  const incrementQuantity = () =>
    setQuantity((prev) => Math.min(prev + 1, product.stockQuantity));
  const decrementQuantity = () =>
    setQuantity((prev) => Math.max(1, prev - 1));

  return (
    <div className="space-y-6">
      {/* Breadcrumb - Show only on desktop */}
      <div className="hidden lg:block">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/">Trang chủ</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            {product.category && (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to={`/category/${product.category.slug}`}>
                      {product.category.name}
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
              </>
            )}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Concierge link */}
      <div className="border border-border/60 px-4 py-3">
        <p className="text-sm font-light text-muted-foreground">
          Liên hệ tư vấn viên riêng:{" "}
          <Link
            to="/about/customer-care"
            className="underline underline-offset-4 hover:text-foreground transition-colors"
          >
            Đặt lịch hẹn
          </Link>
        </p>
      </div>

      {/* Product title and price — stacked */}
      <div className="space-y-2">
        <p className="text-sm font-light text-muted-foreground">
          {product.category?.name}
        </p>
        <h1 className="text-2xl md:text-3xl font-light text-foreground">
          {product.name}
        </h1>
        <div className="flex items-baseline gap-3">
          <p className="text-xl font-light text-foreground">
            {formatPrice(displayPrice)}
          </p>
          {hasDiscount && (
            <p className="text-sm font-light text-muted-foreground line-through">
              {formatPrice(product.price)}
            </p>
          )}
        </div>
      </div>

      {/* Product details */}
      <div className="space-y-4 py-4 border-b border-border">
        {product.material && (
          <div className="space-y-2">
            <h3 className="text-sm font-light text-foreground">Chất liệu</h3>
            <p className="text-sm font-light text-muted-foreground">{product.material}</p>
          </div>
        )}

        {product.weight && (
          <div className="space-y-2">
            <h3 className="text-sm font-light text-foreground">Trọng lượng</h3>
            <p className="text-sm font-light text-muted-foreground">{product.weight}g</p>
          </div>
        )}

        {product.color && (
          <div className="space-y-2">
            <h3 className="text-sm font-light text-foreground">Màu sắc</h3>
            <p className="text-sm font-light text-muted-foreground">{product.color}</p>
          </div>
        )}

        {product.shortDescription && (
          <div className="space-y-2">
            <h3 className="text-sm font-light text-foreground">Ghi chú từ biên tập viên</h3>
            <p className="text-sm font-light text-muted-foreground italic">
              &ldquo;{product.shortDescription}&rdquo;
            </p>
          </div>
        )}
      </div>

      {/* Metal type selector */}
      <div className="space-y-3">
        <h3 className="text-sm font-light text-foreground">Chọn chất liệu:</h3>
        <div className="flex gap-3">
          {METAL_OPTIONS.map((metal) => (
            <button
              key={metal.value}
              onClick={() => setSelectedMetal(metal.value)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 border text-sm font-light transition-colors",
                selectedMetal === metal.value
                  ? "border-foreground"
                  : "border-border hover:border-muted-foreground"
              )}
            >
              <span
                className="w-4 h-4 rounded-full border border-border shrink-0"
                style={{ backgroundColor: metal.color }}
              />
              {metal.label}
            </button>
          ))}
        </div>
      </div>

      {/* Size selector */}
      {sizes.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-light text-foreground">Chọn kích cỡ:</h3>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => (
              <button
                key={size}
                onClick={() => setSelectedSize(size)}
                className={cn(
                  "min-w-[3rem] px-3 py-2 border text-sm font-light transition-colors",
                  selectedSize === size
                    ? "border-foreground bg-foreground text-background"
                    : "border-border hover:border-foreground"
                )}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sizing kit confirmation (bracelet only) */}
      {showBraceletKit && (
        <div className="space-y-3">
          <p className="text-sm font-light text-muted-foreground">
            Xác nhận kích cỡ vòng tay để đảm bảo vừa vặn nhất — bộ đo sẽ được gửi trước:
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setSizingKitConfirmed(true)}
              className={cn(
                "px-6 py-2 border text-sm font-light transition-colors",
                sizingKitConfirmed === true
                  ? "border-foreground bg-foreground text-background"
                  : "border-border hover:border-foreground"
              )}
            >
              Có
            </button>
            <button
              onClick={() => setSizingKitConfirmed(false)}
              className={cn(
                "px-6 py-2 border text-sm font-light transition-colors",
                sizingKitConfirmed === false
                  ? "border-foreground bg-foreground text-background"
                  : "border-border hover:border-foreground"
              )}
            >
              Không
            </button>
          </div>
        </div>
      )}

      {/* Quantity and Add to Cart */}
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <span className="text-sm font-light text-foreground">Số lượng</span>
          <div className="flex items-center border border-border">
            <Button
              variant="ghost"
              size="sm"
              onClick={decrementQuantity}
              disabled={outOfStock}
              className="h-10 w-10 p-0 hover:bg-transparent hover:opacity-50 rounded-none border-none"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="h-10 flex items-center px-4 text-sm font-light min-w-12 justify-center border-l border-r border-border">
              {quantity}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={incrementQuantity}
              disabled={outOfStock || quantity >= product.stockQuantity}
              className="h-10 w-10 p-0 hover:bg-transparent hover:opacity-50 rounded-none border-none"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Size chart button */}
        <button
          onClick={() => setIsSizeChartOpen(true)}
          className="flex items-center gap-2 text-sm font-light text-muted-foreground hover:text-foreground transition-colors"
        >
          <Ruler className="h-4 w-4" />
          Bảng kích cỡ
        </button>

        <Button
          className="w-full h-12 bg-foreground text-background hover:bg-foreground/90 font-light rounded-none"
          onClick={handleAddToBag}
          disabled={outOfStock}
        >
          {outOfStock ? "Hết hàng" : "Thêm vào giỏ"}
        </Button>
      </div>

      {/* Size chart dialog */}
      <SizeChartDialog
        open={isSizeChartOpen}
        onOpenChange={setIsSizeChartOpen}
        defaultTab={getDefaultTab(categorySlug)}
      />
    </div>
  );
};

export default ProductInfo;
