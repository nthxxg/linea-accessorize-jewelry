import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "react-router-dom";
import Pagination from "./Pagination";
import type { ProductListItem } from "@/types/api.types";
import MaterialSwatchRow from "@/components/product/MaterialSwatchRow";
import PriceDisplay from "@/components/product/PriceDisplay";
import DiscountBadge from "@/components/product/DiscountBadge";

function getDisplayImages(
  images: ProductListItem["images"],
  selectedMaterialId: string | null,
): { primary: string; secondary: string | null } {
  const sorted = [...images].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  // When a material is actively selected AND has matching images, scope BOTH primary and
  // secondary to that material — otherwise the hover overlay would show a different material's
  // image after a swatch click and mask the swap.
  if (selectedMaterialId) {
    const matched = sorted.filter((img) => img.materialId === selectedMaterialId);
    if (matched.length > 0) {
      return { primary: matched[0].url, secondary: matched[1]?.url ?? null };
    }
  }

  const primary = sorted.find((img) => img.isPrimary)?.url ?? sorted[0]?.url ?? "/placeholder.svg";
  const secondary = sorted.find((img) => !img.isPrimary && img.url !== primary)?.url ?? null;
  return { primary, secondary };
}

interface ProductGridProps {
  products?: ProductListItem[];
  isLoading?: boolean;
  pagination?: {
    page: number;
    totalPages: number;
  };
  onPageChange?: (page: number) => void;
}

const ProductGridSkeleton = () => (
  <section className="w-full px-6 mb-16">
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i}>
          <Skeleton className="aspect-square w-full mb-3" />
          <Skeleton className="h-4 w-3/4 mb-1" />
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  </section>
);

const ProductGridCard = ({ product }: { product: ProductListItem }) => {
  const materials = product.materials ?? [];
  // Pre-select the first material so its swatch is highlighted on initial render —
  // matches the reference UX (Lolovivi) where the leading swatch is always active.
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(
    materials[0]?.id ?? null,
  );

  const { primary: primaryImg, secondary: secondaryImg } = getDisplayImages(
    product.images,
    selectedMaterialId,
  );

  return (
    <Link to={`/san-pham/${product.slug}`}>
      <Card className="border-none shadow-none bg-transparent group cursor-pointer">
        <CardContent className="p-0">
          <div className="aspect-square mb-3 overflow-hidden bg-muted/10 relative">
            <img
              src={primaryImg}
              alt={product.name}
              className={`w-full h-full object-cover transition-all duration-300 ${secondaryImg ? "group-hover:opacity-0" : ""}`}
              loading="lazy"
            />
            {secondaryImg && (
              <img
                src={secondaryImg}
                alt={`${product.name} phong cách`}
                className="absolute inset-0 w-full h-full object-cover transition-all duration-300 opacity-0 group-hover:opacity-100"
                loading="lazy"
              />
            )}
            <div className="absolute inset-0 bg-black/[0.03]" />
            {product.isFeatured && (
              <div className="absolute top-2 left-2 px-2 py-1 text-xs font-medium text-black">
                MỚI
              </div>
            )}
            <DiscountBadge
              price={product.price}
              discountPrice={product.discountPrice}
              className="absolute top-2 right-2"
            />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-medium text-foreground">{product.name}</h3>
            <PriceDisplay
              price={product.price}
              discountPrice={product.discountPrice}
              size="sm"
            />
            {materials.length > 0 && (
              <MaterialSwatchRow
                materials={materials}
                selectedMaterialId={selectedMaterialId}
                onSelect={setSelectedMaterialId}
                size="sm"
                className="pt-2 justify-center"
              />
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

const ProductGrid = ({ products, isLoading, pagination, onPageChange }: ProductGridProps) => {
  if (isLoading) return <ProductGridSkeleton />;

  if (!products || products.length === 0) {
    return (
      <section className="w-full px-6 mb-16">
        <div className="flex flex-col items-center py-20 gap-4 text-center">
          <p className="font-serif text-lg text-foreground">Không tìm thấy sản phẩm</p>
          <p className="text-sm text-muted-foreground">
            Hãy thử điều chỉnh bộ lọc hoặc duyệt danh mục khác.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full px-6 mb-16">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        {products.map((product) => (
          <ProductGridCard key={product.id} product={product} />
        ))}
      </div>

      {pagination && onPageChange && (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={onPageChange}
        />
      )}
    </section>
  );
};

export default ProductGrid;
