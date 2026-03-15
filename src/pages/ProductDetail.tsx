import { useParams, Link } from "react-router-dom";
import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import ProductImageGallery from "../components/product/ProductImageGallery";
import ProductInfo from "../components/product/ProductInfo";
import ProductDescription from "../components/product/ProductDescription";
import ProductCarousel from "../components/content/ProductCarousel";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useProduct, useRelatedProducts, useProducts } from "@/hooks/useProductQueries";

const ProductDetailSkeleton = () => (
  <section className="w-full px-6 max-w-[1400px] mx-auto">
    <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-0">
      <div className="space-y-4">
        <Skeleton className="aspect-[4/5] w-full" />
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

  const categorySlug = product?.category?.slug;
  const { data: categoryProducts, isLoading: categoryLoading } = useProducts(
    categorySlug && product?.categoryId
      ? { categoryId: product.categoryId, limit: 8 }
      : undefined,
  );

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-6 px-6">
          <div className="flex flex-col items-center py-20 gap-4 text-center">
            <p className="font-serif text-lg text-foreground">Product not found</p>
            <p className="text-sm text-muted-foreground">
              The product you&apos;re looking for doesn&apos;t exist or has been removed.
            </p>
            <Link to="/" className="text-sm underline text-foreground hover:text-muted-foreground">
              Back to Home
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
              {/* Breadcrumb - Show above image on smaller screens */}
              <div className="lg:hidden mb-6">
                <Breadcrumb>
                  <BreadcrumbList>
                    <BreadcrumbItem>
                      <BreadcrumbLink asChild>
                        <Link to="/">Home</Link>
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

              <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-0">
                <ProductImageGallery images={product.images ?? []} productName={product.name} />

                <div className="lg:pl-16 mt-8 lg:mt-0 lg:sticky lg:top-8 lg:h-fit">
                  <ProductInfo product={product} />
                  <ProductDescription product={product} />
                </div>
              </div>
            </section>

            {relatedProducts && relatedProducts.length > 0 && (
              <section className="w-full mt-16 lg:mt-24">
                <div className="mb-4 px-6">
                  <h2 className="text-sm font-light text-foreground">Bạn cũng có thể thích</h2>
                </div>
                <ProductCarousel products={relatedProducts} isLoading={relatedLoading} />
              </section>
            )}

            {categoryProducts?.data && categoryProducts.data.length > 0 && product.category && (
              <section className="w-full">
                <div className="mb-4 px-6">
                   <h2 className="text-sm font-light text-foreground">
                     {product.category.name} khác của chúng tôi
                   </h2>
                </div>
                <ProductCarousel products={categoryProducts.data} isLoading={categoryLoading} />
              </section>
            )}
          </>
        ) : null}
      </main>

      <Footer />
    </div>
  );
};

export default ProductDetail;
