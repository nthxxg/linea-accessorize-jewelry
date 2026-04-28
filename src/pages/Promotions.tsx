import { useState, useMemo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import CategoryHeader from "../components/category/CategoryHeader";
import FilterSortBar, {
  FilterSidebar,
  PRICE_MAX,
  type CategoryFilters,
} from "../components/category/FilterSortBar";
import ProductGrid from "../components/category/ProductGrid";
import { useProducts, useDistinctMaterials } from "@/hooks/useProductQueries";

type ApiSort = "newest" | "price_asc" | "price_desc" | "best_selling" | "discount";

const SORT_MAP: Record<string, ApiSort | undefined> = {
  featured: undefined,
  "price-low": "price_asc",
  "price-high": "price_desc",
  newest: "newest",
};

const Promotions = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { data: distinctMaterials = [] } = useDistinctMaterials();

  const filters: CategoryFilters = useMemo(
    () => ({
      categories: [],
      priceRange: [
        Number(searchParams.get("minPrice")) || 0,
        Number(searchParams.get("maxPrice")) || PRICE_MAX,
      ] as [number, number],
      materials: searchParams.get("material")?.split("|").filter(Boolean) ?? [],
    }),
    [searchParams],
  );

  const sortBy = searchParams.get("sort") ?? "featured";
  const page = Number(searchParams.get("page")) || 1;
  const sort = SORT_MAP[sortBy];

  const { data, isLoading } = useProducts({
    onSale: true,
    page,
    limit: 24,
    sort,
    minPrice: filters.priceRange[0] > 0 ? filters.priceRange[0] : undefined,
    maxPrice: filters.priceRange[1] < PRICE_MAX ? filters.priceRange[1] : undefined,
    material: filters.materials.length > 0 ? filters.materials.join("|") : undefined,
  });

  const handleFiltersChange = useCallback(
    (newFilters: CategoryFilters) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete("page");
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

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-6">
        <CategoryHeader categoryName={t('nav.promotions')} />
        <FilterSortBar
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onClearFilters={handleClearFilters}
          itemCount={data?.pagination.total ?? 0}
          sortBy={sortBy}
          onSortChange={handleSortChange}
          categoryOptions={[]}
          materialOptions={distinctMaterials}
          mobileOpen={mobileFiltersOpen}
          setMobileOpen={setMobileFiltersOpen}
        />
        <div className="flex">
          <FilterSidebar
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onClearFilters={handleClearFilters}
            categoryOptions={[]}
            materialOptions={distinctMaterials}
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

export default Promotions;
