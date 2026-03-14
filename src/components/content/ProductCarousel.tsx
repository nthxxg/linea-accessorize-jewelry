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

function formatPrice(price: number, discountPrice?: number | null) {
  const display = discountPrice ?? price;
  return `₫${display.toLocaleString("en-US")}`;
}

function getPrimaryImage(images: ProductListItem["images"]): string {
  const primary = images.find((img) => img.isPrimary);
  return primary?.url ?? images[0]?.url ?? "/placeholder.svg";
}

function getSecondaryImage(images: ProductListItem["images"]): string | null {
  if (images.length < 2) return null;
  const nonPrimary = images.find((img) => !img.isPrimary);
  return nonPrimary?.url ?? null;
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
          <Skeleton className="h-3 w-16 mb-1" />
          <div className="flex justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-16" />
          </div>
        </div>
      ))}
    </div>
  </section>
);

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
            to="/category/shop"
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
          {products.map((product) => {
            const primaryImg = getPrimaryImage(product.images);
            const secondaryImg = getSecondaryImage(product.images);

            return (
              <CarouselItem
                key={product.id}
                className="basis-1/2 md:basis-1/3 lg:basis-1/4 pr-2 md:pr-4"
              >
                <Link to={`/product/${product.slug}`}>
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
                            alt={`${product.name} lifestyle`}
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
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-light text-muted-foreground">
                          {product.category.name}
                        </p>
                        <div className="flex justify-between items-center">
                          <h3 className="text-sm font-medium text-foreground">
                            {product.name}
                          </h3>
                          <p className="text-sm font-light text-foreground">
                            {formatPrice(product.price, product.discountPrice)}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </CarouselItem>
            );
          })}
        </CarouselContent>
        <CarouselPrevious className="hidden md:flex -left-3 opacity-0 group-hover/carousel:opacity-100 transition-opacity" />
        <CarouselNext className="hidden md:flex -right-3 opacity-0 group-hover/carousel:opacity-100 transition-opacity" />
      </Carousel>
    </section>
  );
};

export default ProductCarousel;
