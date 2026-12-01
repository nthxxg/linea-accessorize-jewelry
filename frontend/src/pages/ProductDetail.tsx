import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import ProductImageGallery from "../components/product/ProductImageGallery";
import ProductInfo from "../components/product/ProductInfo";
import ProductDescription from "../components/product/ProductDescription";
import RelatedProductsGrid from "../components/product/RelatedProductsGrid";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useProduct, useRelatedProducts } from "@/hooks/useProductQueries";

const ProductDetailSkeleton = () => (
  <section className="w-full px-6 max-w-[1400px] mx-auto">
    <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-0">
      <div className="space-y-4">
        <Skeleton className="aspect-square w-full" />
      </div>
      <div className="lg:pl-16 mt-8 lg:mt-0 space-y-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  </section>
);

const ProductDetail = () => {
  const { productId: slug } = useParams();
  const { data: product, isLoading, error } = useProduct(slug);
  const { data: relatedProducts, isLoading: relatedLoading } = useRelatedProducts(slug);
  // Shared state — picking a material in ProductInfo makes the gallery jump to that material's first image.
  // Material selection is fully controlled here; ProductInfo derives display from this id and emits clicks back.
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(null);

  // Reset to the first active material whenever the loaded product changes (mount or SPA navigation).
  // Without this reset, navigating between products with React Query cache hits would keep a stale id.
  useEffect(() => {
    if (!product) return;
    const firstId = product.materials?.find((m) => m.isActive)?.id ?? null;
    setSelectedMaterialId(firstId);
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-6 px-6">
          <div className="flex flex-col items-center py-20 gap-4 text-center">
            <p className="font-serif text-lg text-foreground">Không tìm thấy sản phẩm</p>
            <p className="text-sm text-muted-foreground">
              Sản phẩm bạn đang tìm kiếm không tồn tại hoặc đã bị xóa.
            </p>
            <Link to="/" className="text-sm underline text-foreground hover:text-muted-foreground">
              Quay lại trang chủ
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="pt-6">
        {isLoading ? (
          <ProductDetailSkeleton />
        ) : product ? (
          <>
            <section className="w-full px-6 max-w-[1400px] mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-0 lg:gap-x-16">
                {/* Image column — breadcrumb above image, left-aligned */}
                <div>
                  <div className="mb-3">
                    <Breadcrumb>
                      <BreadcrumbList>
                        <BreadcrumbItem>
                          <BreadcrumbLink asChild>
                            <Link to="/">Trang chủ</Link>
                          </BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        {product.category && (
                          <BreadcrumbItem>
                            <BreadcrumbLink asChild>
                              <Link to={`/danh-muc/${product.category.slug}`}>
                                {product.category.name}
                              </Link>
                            </BreadcrumbLink>
                          </BreadcrumbItem>
                        )}
                      </BreadcrumbList>
                    </Breadcrumb>
                  </div>
                  <ProductImageGallery
                    images={product.images ?? []}
                    productName={product.name}
                    selectedMaterialId={selectedMaterialId}
                  />
                </div>

                <div className="mt-8 lg:mt-0 lg:pl-8 lg:pt-16 lg:sticky lg:top-8 lg:h-fit">
                  <ProductInfo
                    product={product}
                    selectedMaterialId={selectedMaterialId}
                    onMaterialChange={setSelectedMaterialId}
                  />
                  <ProductDescription product={product} />
                </div>
              </div>
            </section>

            <RelatedProductsGrid products={relatedProducts} isLoading={relatedLoading} />
          </>
        ) : null}
      </main>

      <Footer />
    </div>
  );
};

export default ProductDetail;
