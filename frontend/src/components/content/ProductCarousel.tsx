import { useState } from "react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from "@/components/ui/carousel";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "react-router-dom";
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

interface ProductCarouselProps {
  products?: ProductListItem[];
  isLoading?: boolean;
  title?: string;
}

const ProductCarouselSkeleton = () => (
  <section className="w-full mb-24 px-6">
    <div className="flex gap-4 overflow-hidden">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="basis-1/2 md:basis-1/3 lg:basis-1/4 shrink-0">
          <Skeleton className="aspect-square w-full mb-3" />
          <Skeleton className="h-4 w-3/4 mb-1" />
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  </section>
);

const ProductCarouselCard = ({ product }: { product: ProductListItem }) => {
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
    <Link to={`/san-pham/${product.slug}`}>
      <Card className="border-none shadow-none bg-transparent group">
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

const ProductCarousel = ({ products, isLoading, title }: ProductCarouselProps) => {
  if (isLoading) return <ProductCarouselSkeleton />;
  if (!products || products.length === 0) return null;

  return (
    <section className="w-full mb-24 px-6">
      {title && (
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg md:text-xl font-normal text-foreground">
            {title}
          </h2>
          <Link
            to="/danh-muc/cua-hang"
            className="text-sm font-light text-foreground hover:text-foreground/70 transition-colors duration-200"
          >
            Xem Tất Cả
          </Link>
        </div>
      )}
      <Carousel
        opts={{
          align: "start",
          loop: false,
        }}
        className="w-full group/carousel"
      >
        <CarouselContent>
          {products.map((product) => (
            <CarouselItem
              key={product.id}
              className="basis-1/2 md:basis-1/3 lg:basis-1/4 pr-2 md:pr-4"
            >
              <ProductCarouselCard product={product} />
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="hidden md:flex -left-3 opacity-0 group-hover/carousel:opacity-100 transition-opacity" />
        <CarouselNext className="hidden md:flex -right-3 opacity-0 group-hover/carousel:opacity-100 transition-opacity" />
      </Carousel>
    </section>
  );
};

export default ProductCarousel;
