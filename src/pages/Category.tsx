import { useState, useMemo, useCallback } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import CategoryHeader from "../components/category/CategoryHeader";
import FilterSortBar, {
  FilterSidebar,
  PRICE_MAX,
  DEFAULT_FILTERS,
  type CategoryFilters,
} from "../components/category/FilterSortBar";
import ProductGrid from "../components/category/ProductGrid";
import { useProducts, useCategories, useDistinctMaterials } from "@/hooks/useProductQueries";
import NotFound from "./NotFound";

type ApiSort = "newest" | "price_asc" | "price_desc" | "best_selling" | "discount";

const SORT_MAP: Record<string, ApiSort | undefined> = {
  featured: undefined,
  "price-low": "price_asc",
  "price-high": "price_desc",
  newest: "newest",
};

const Category = () => {
  const { category: categorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { data: categories } = useCategories();
  const { data: distinctMaterials = [] } = useDistinctMaterials();

  // Resolve route slug → category (matches inactive categories too so we can 404 them)
  const routeCategory = useMemo(() => {
    if (!categorySlug || !categories) return undefined;
    return categories.find(
      (c) => c.slug === categorySlug.toLowerCase(),
    );
  }, [categorySlug, categories]);

  // Virtual slugs like "cua-hang" / "hang-moi-trong-tuan" don't match any DB category;
  // they fall through to "show all". Only 404 when the slug resolves to a real
  // category that has been deactivated.
  const isInactiveCategorySlug =
    categories !== undefined && routeCategory !== undefined && !routeCategory.isActive;

  const routeCategoryId = routeCategory?.id;

  // Derive filter state from URL params
  const filters: CategoryFilters = useMemo(() => ({
    categories: searchParams.get("categories")?.split("|").filter(Boolean) ?? [],
    priceRange: [
      Number(searchParams.get("minPrice")) || 0,
      Number(searchParams.get("maxPrice")) || PRICE_MAX,
    ] as [number, number],
    materials: searchParams.get("material")?.split("|").filter(Boolean) ?? [],
  }), [searchParams]);

  const sortBy = searchParams.get("sort") ?? "featured";
  const page = Number(searchParams.get("page")) || 1;

  // Build categoryId for API: route category + any additional filter categories
  const apiCategoryId = useMemo(() => {
    const ids: string[] = [];
    if (routeCategoryId) ids.push(routeCategoryId);
    for (const id of filters.categories) {
      if (!ids.includes(id)) ids.push(id);
    }
    return ids.length > 0 ? ids.join("|") : undefined;
  }, [routeCategoryId, filters.categories]);

  const sort = SORT_MAP[sortBy];

  const { data, isLoading } = useProducts({
    categoryId: apiCategoryId,
    page,
    limit: 24,
    sort,
    minPrice: filters.priceRange[0] > 0 ? filters.priceRange[0] : undefined,
    maxPrice: filters.priceRange[1] < PRICE_MAX ? filters.priceRange[1] : undefined,
    material: filters.materials.length > 0 ? filters.materials.join("|") : undefined,
  });

  // Category options for filter panel (all active categories)
  const categoryOptions = useMemo(
    () =>
      (categories ?? [])
        .filter((c) => c.isActive)
        .map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
    [categories],
  );

  const handleFiltersChange = useCallback(
    (newFilters: CategoryFilters) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          // Reset page on filter change
          next.delete("page");

          // Categories
          if (newFilters.categories.length > 0) {
            next.set("categories", newFilters.categories.join("|"));
          } else {
            next.delete("categories");
          }

          // Price
          if (newFilters.priceRange[0] > 0) {
            next.set("minPrice", String(newFilters.priceRange[0]));
          } else {
            next.delete("minPrice");
          }
          if (newFilters.priceRange[1] < PRICE_MAX) {
            next.set("maxPrice", String(newFilters.priceRange[1]));
          } else {
            next.delete("maxPrice");
          }

          // Materials
          if (newFilters.materials.length > 0) {
            next.set("material", newFilters.materials.join("|"));
          } else {
            next.delete("material");
          }

          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const handleClearFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("categories");
        next.delete("minPrice");
        next.delete("maxPrice");
        next.delete("material");
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const handleSortChange = useCallback(
    (value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === "featured") {
            next.delete("sort");
          } else {
            next.set("sort", value);
          }
          next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const handlePageChange = (newPage: number) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (newPage <= 1) {
          next.delete("page");
        } else {
          next.set("page", String(newPage));
        }
        return next;
      },
      { replace: true },
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (isInactiveCategorySlug) {
    return <NotFound />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="pt-6">
        <CategoryHeader categoryName={routeCategory?.name || "Tất cả sản phẩm"} />

        <FilterSortBar
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onClearFilters={handleClearFilters}
          itemCount={data?.pagination.total ?? 0}
          sortBy={sortBy}
          onSortChange={handleSortChange}
          categoryOptions={categoryOptions}
          materialOptions={distinctMaterials}
          currentCategorySlug={routeCategory?.slug}
          mobileOpen={mobileFiltersOpen}
          setMobileOpen={setMobileFiltersOpen}
        />

        <div className="flex">
          <FilterSidebar
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onClearFilters={handleClearFilters}
            categoryOptions={categoryOptions}
            materialOptions={distinctMaterials}
            currentCategorySlug={routeCategory?.slug}
          />

          <div className="flex-1 min-w-0">
            <ProductGrid
              products={data?.data}
              isLoading={isLoading}
              pagination={
                data?.pagination
                  ? {
                      page: data.pagination.page,
                      totalPages: data.pagination.totalPages,
                    }
                  : undefined
              }
              onPageChange={handlePageChange}
            />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Category;
