import { useState, useMemo } from "react";
import { useParams } from "react-router-dom";
import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import CategoryHeader from "../components/category/CategoryHeader";
import FilterSortBar from "../components/category/FilterSortBar";
import ProductGrid from "../components/category/ProductGrid";
import { useProducts, useCategories } from "@/hooks/useProductQueries";

type SortValue = 'newest' | 'price_asc' | 'price_desc' | 'best_selling';

const SORT_MAP: Record<string, SortValue | undefined> = {
  featured: undefined,
  'price-low': 'price_asc',
  'price-high': 'price_desc',
  newest: 'newest',
};

const Category = () => {
  const { category: categorySlug } = useParams();
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState("featured");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { data: categories } = useCategories();

  const categoryId = useMemo(() => {
    if (!categorySlug || !categories) return undefined;
    const found = categories.find(
      (c) => c.slug === categorySlug.toLowerCase(),
    );
    return found?.id;
  }, [categorySlug, categories]);

  const sort = SORT_MAP[sortBy];

  const { data, isLoading } = useProducts({
    categoryId,
    page,
    limit: 24,
    sort,
  });

  const handleSortChange = (value: string) => {
    setSortBy(value);
    setPage(1);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="pt-6">
        <CategoryHeader category={categorySlug || "Tất cả sản phẩm"} />

        <FilterSortBar
          filtersOpen={filtersOpen}
          setFiltersOpen={setFiltersOpen}
          itemCount={data?.pagination.total ?? 0}
          sortBy={sortBy}
          onSortChange={handleSortChange}
        />

        <ProductGrid
          products={data?.data}
          isLoading={isLoading}
          pagination={
            data?.pagination
              ? { page: data.pagination.page, totalPages: data.pagination.totalPages }
              : undefined
          }
          onPageChange={handlePageChange}
        />
      </main>

      <Footer />
    </div>
  );
};

export default Category;
