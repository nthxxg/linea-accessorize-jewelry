import { useState } from "react";
import { Link } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProductListItem } from "@/types/api.types";
import MaterialSwatchRow from "@/components/product/MaterialSwatchRow";
import PriceDisplay from "@/components/product/PriceDisplay";
import DiscountBadge from "@/components/product/DiscountBadge";

function getDisplayImages(
  images: ProductListItem["images"],
  selectedMaterialId: string | null,
): { primary: string; secondary: string | null } {
  const sorted = [...images].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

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

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      className="w-3.5 h-3.5"
      fill={filled ? "hsl(var(--brand))" : "none"}
      stroke={filled ? "hsl(var(--brand))" : "hsl(var(--muted-foreground))"}
      strokeWidth="1"
    >
      <path
        fillRule="evenodd"
        d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

interface RelatedProductsGridProps {
  products?: ProductListItem[];
  isLoading?: boolean;
}

const GridSkeleton = () => (
  <section className="w-full mt-16 lg:mt-24 px-6 max-w-[1400px] mx-auto">
    <hr className="border-border mb-10" />
    <Skeleton className="h-8 w-64 mx-auto mb-10" />
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex flex-col items-center">
          <Skeleton className="aspect-square w-full mb-3" />
          <Skeleton className="h-4 w-3/4 mb-2" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  </section>
);

const RelatedProductCard = ({ product }: { product: ProductListItem }) => {
  const materials = product.materials ?? [];
  // Pre-select the first material so its swatch is highlighted on initial render
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(
    materials[0]?.id ?? null,
  );

  const { primary: primaryImg, secondary: secondaryImg } = getDisplayImages(
    product.images,
    selectedMaterialId,
  );

  return (
    <Link
      to={`/san-pham/${product.slug}`}
      className="group flex flex-col items-center text-center"
    >
      <div className="aspect-square w-full mb-3 overflow-hidden bg-muted/10 relative">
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
        <DiscountBadge
          price={product.price}
          discountPrice={product.discountPrice}
          className="absolute top-2 right-2"
        />
      </div>
      <h3 className="text-sm font-medium text-foreground mb-1">{product.name}</h3>
      <PriceDisplay
        price={product.price}
        discountPrice={product.discountPrice}
        size="sm"
      />
      {product.averageRating != null && product.averageRating > 0 && (
        <div className="flex items-center gap-1 mt-1.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <StarIcon key={star} filled={star <= Math.round(product.averageRating!)} />
          ))}
          <span className="text-xs text-muted-foreground ml-0.5">
            ({product.totalReviews})
          </span>
        </div>
      )}
      {materials.length > 0 && (
        <MaterialSwatchRow
          materials={materials}
          selectedMaterialId={selectedMaterialId}
          onSelect={setSelectedMaterialId}
          size="sm"
          className="mt-2 justify-center"
        />
      )}
    </Link>
  );
};

const RelatedProductsGrid = ({ products, isLoading }: RelatedProductsGridProps) => {
  if (isLoading) return <GridSkeleton />;
  if (!products || products.length === 0) return null;

  return (
    <section className="w-full mt-16 lg:mt-24 px-6 max-w-[1400px] mx-auto">
      <hr className="border-border mb-10" />
      <h2 className="font-sans text-2xl md:text-3xl font-light tracking-wide text-center mb-10">
        Bạn cũng có thể thích
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
        {products.map((product) => (
          <RelatedProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
};

export default RelatedProductsGrid;
