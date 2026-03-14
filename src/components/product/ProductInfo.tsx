import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from "@/components/ui/breadcrumb";
import Minus from "lucide-react/dist/esm/icons/minus";
import Plus from "lucide-react/dist/esm/icons/plus";
import { useCartStore } from "@/stores/cartStore";
import { toast } from "sonner";
import type { Product } from "@/types/api.types";

function formatPrice(price: number) {
  return `₫${price.toLocaleString("vi-VN")}`;
}

interface ProductInfoProps {
  product: Product;
}

const ProductInfo = ({ product }: ProductInfoProps) => {
  const [quantity, setQuantity] = useState(1);
  const addItem = useCartStore((state) => state.addItem);

  const displayPrice = product.discountPrice ?? product.price;
  const hasDiscount = product.discountPrice != null && product.discountPrice < product.price;
  const outOfStock = product.stockQuantity <= 0;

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
                <BreadcrumbSeparator />
              </>
            )}
            <BreadcrumbItem>
              <BreadcrumbPage>{product.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Product title and price */}
      <div className="space-y-2">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-light text-muted-foreground mb-1">
              {product.category?.name}
            </p>
            <h1 className="text-2xl md:text-3xl font-light text-foreground">
              {product.name}
            </h1>
          </div>
          <div className="text-right">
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

        <Button
          className="w-full h-12 bg-foreground text-background hover:bg-foreground/90 font-light rounded-none"
          onClick={handleAddToBag}
          disabled={outOfStock}
        >
          {outOfStock ? "Hết hàng" : "Thêm vào giỏ"}
        </Button>
      </div>
    </div>
  );
};

export default ProductInfo;
