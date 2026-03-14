import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "react-router-dom";
import Pagination from "./Pagination";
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
        {products.map((product) => {
          const primaryImg = getPrimaryImage(product.images);
          const secondaryImg = getSecondaryImage(product.images);

          return (
            <Link key={product.id} to={`/product/${product.slug}`}>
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
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-light text-foreground">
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
          );
        })}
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
