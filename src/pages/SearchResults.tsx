import { useState, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import Search from "lucide-react/dist/esm/icons/search";
import SlidersHorizontal from "lucide-react/dist/esm/icons/sliders-horizontal";
import Heart from "lucide-react/dist/esm/icons/heart";
import SearchX from "lucide-react/dist/esm/icons/search-x";
import ChevronLeft from "lucide-react/dist/esm/icons/chevron-left";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { useProducts, useCategories, useBrands } from "@/hooks/useProductQueries";
import type { ProductListItem } from "@/types/api.types";

// ── Types ─────────────────────────────────────────────────────────────────────

interface SearchFilters {
  categories: string[];
  priceRange: [number, number];
  materials: string[];
  brands: string[];
  sort: "relevance" | "price_asc" | "price_desc" | "newest";
}

// ── Constants ─────────────────────────────────────────────────────────────────

const MATERIALS  = ["Gold", "Silver", "Rose Gold", "Stainless Steel", "Pearl"];
const PRICE_MAX  = 5_000_000;
const PAGE_SIZE  = 12;

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatVND(n: number) {
  return `₫${n.toLocaleString("vi-VN")}`;
}

function highlightKeyword(text: string, keyword: string) {
  if (!keyword.trim()) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(keyword.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark
        className="bg-transparent font-medium not-italic"
        style={{ color: "hsl(var(--gold))" }}
      >
        {text.slice(idx, idx + keyword.length)}
      </mark>
      {text.slice(idx + keyword.length)}
    </>
  );
}

function getPrimaryImage(images: ProductListItem["images"]): string {
  const primary = images.find((img) => img.isPrimary);
  return primary?.url ?? images[0]?.url ?? "/placeholder.svg";
}

// ── Default filters factory ───────────────────────────────────────────────────

const DEFAULT_FILTERS: SearchFilters = {
  categories: [],
  priceRange:  [0, PRICE_MAX],
  materials:  [],
  brands:     [],
  sort:       "relevance",
};

// ── Filter panel (reused in sidebar + Sheet) ──────────────────────────────────

interface FilterPanelProps {
  filters: SearchFilters;
  onChange: (f: SearchFilters) => void;
  onClear: () => void;
  categoryNames: string[];
  brandNames: string[];
}

function FilterPanel({ filters, onChange, onClear, categoryNames, brandNames }: FilterPanelProps) {
  function toggleArr<K extends "categories" | "materials" | "brands">(
    key: K,
    value: string,
  ) {
    const arr = filters[key] as string[];
    onChange({
      ...filters,
      [key]: arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value],
    });
  }

  return (
    <div className="space-y-2">
      <Accordion type="multiple" defaultValue={["category", "price", "material", "brand"]}>
        {/* Category */}
        <AccordionItem value="category" className="border-b border-border">
          <AccordionTrigger className="py-3 text-sm font-medium font-sans hover:no-underline">
            Danh mục
          </AccordionTrigger>
          <AccordionContent className="pb-3 space-y-2">
            {categoryNames.map((cat) => (
              <label key={cat} className="flex items-center gap-2.5 cursor-pointer group">
                <Checkbox
                  checked={filters.categories.includes(cat)}
                  onCheckedChange={() => toggleArr("categories", cat)}
                  className="data-[state=checked]:border-[hsl(var(--gold))]"
                  style={
                    filters.categories.includes(cat)
                      ? { backgroundColor: "hsl(var(--gold))", borderColor: "hsl(var(--gold))" }
                      : {}
                  }
                />
                <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                  {cat}
                </span>
              </label>
            ))}
          </AccordionContent>
        </AccordionItem>

        {/* Price Range */}
        <AccordionItem value="price" className="border-b border-border">
          <AccordionTrigger className="py-3 text-sm font-medium font-sans hover:no-underline">
            Khoảng giá
          </AccordionTrigger>
          <AccordionContent className="pb-4">
            <Slider
              min={0}
              max={PRICE_MAX}
              step={50_000}
              value={filters.priceRange}
              onValueChange={(v) =>
                onChange({ ...filters, priceRange: v as [number, number] })
              }
              className="mt-1"
            />
            <div className="flex justify-between mt-2">
              <span className="text-xs text-muted-foreground">{formatVND(filters.priceRange[0])}</span>
              <span className="text-xs text-muted-foreground">{formatVND(filters.priceRange[1])}</span>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Material */}
        <AccordionItem value="material" className="border-b border-border">
          <AccordionTrigger className="py-3 text-sm font-medium font-sans hover:no-underline">
            Chất liệu
          </AccordionTrigger>
          <AccordionContent className="pb-3 space-y-2">
            {MATERIALS.map((mat) => (
              <label key={mat} className="flex items-center gap-2.5 cursor-pointer group">
                <Checkbox
                  checked={filters.materials.includes(mat)}
                  onCheckedChange={() => toggleArr("materials", mat)}
                  style={
                    filters.materials.includes(mat)
                      ? { backgroundColor: "hsl(var(--gold))", borderColor: "hsl(var(--gold))" }
                      : {}
                  }
                />
                <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                  {mat}
                </span>
              </label>
            ))}
          </AccordionContent>
        </AccordionItem>

        {/* Brand */}
        <AccordionItem value="brand" className="border-b-0">
          <AccordionTrigger className="py-3 text-sm font-medium font-sans hover:no-underline">
            Thương hiệu
          </AccordionTrigger>
          <AccordionContent className="pb-3 space-y-2">
            {brandNames.map((brand) => (
              <label key={brand} className="flex items-center gap-2.5 cursor-pointer group">
                <Checkbox
                  checked={filters.brands.includes(brand)}
                  onCheckedChange={() => toggleArr("brands", brand)}
                  style={
                    filters.brands.includes(brand)
                      ? { backgroundColor: "hsl(var(--gold))", borderColor: "hsl(var(--gold))" }
                      : {}
                  }
                />
                <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                  {brand}
                </span>
              </label>
            ))}
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <button
        onClick={onClear}
        className="text-xs font-sans text-muted-foreground underline-offset-4 hover:underline hover:text-foreground transition-colors pt-2"
      >
        Xóa tất cả bộ lọc
      </button>
    </div>
  );
}

// ── Skeleton grid ─────────────────────────────────────────────────────────────

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  );
}

// ── Product card ──────────────────────────────────────────────────────────────

interface ProductCardProps {
  product: ProductListItem;
  keyword: string;
  wishlisted: boolean;
  onToggleWishlist: (id: string) => void;
}

function ProductCard({ product, keyword, wishlisted, onToggleWishlist }: ProductCardProps) {
  const navigate = useNavigate();
  const imageUrl = getPrimaryImage(product.images);
  const displayPrice = product.discountPrice ?? product.price;

  return (
    <div
      className="group cursor-pointer"
      onClick={() => navigate(`/product/${product.slug}`)}
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        <img
          src={imageUrl}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        {/* Wishlist heart */}
        <button
          className="absolute top-3 right-3 h-8 w-8 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center shadow-sm transition-all hover:scale-110 z-10"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={wishlisted ? "Xóa khỏi danh sách yêu thích" : "Thêm vào danh sách yêu thích"}
        >
          <Heart
            size={15}
            className={cn(
              "transition-colors",
              wishlisted ? "fill-current" : "",
            )}
            style={{ color: wishlisted ? "hsl(var(--gold))" : "hsl(var(--muted-foreground))" }}
          />
        </button>
      </div>

      {/* Info */}
      <div className="mt-3 space-y-0.5 px-0.5">
        <p className="text-[11px] font-sans uppercase tracking-widest text-muted-foreground">
          {product.brand?.name ?? product.category.name}
        </p>
        <p className="text-sm font-medium text-foreground leading-snug group-hover:text-[hsl(var(--gold))] transition-colors">
          {highlightKeyword(product.name, keyword)}
        </p>
        <p
          className="text-sm font-medium mt-1"
          style={{ color: "hsl(var(--gold))" }}
        >
          {formatVND(displayPrice)}
        </p>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";

  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [inputValue, setInputValue] = useState(query);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Fetch categories and brands for filter options
  const { data: categories } = useCategories();
  const { data: brands } = useBrands();

  const categoryNames = categories?.map((c) => c.name) ?? [];
  const brandNames = brands?.map((b) => b.name) ?? [];

  // Resolve filter names to IDs for API call
  const categoryId = (() => {
    if (filters.categories.length === 0 || !categories) return undefined;
    const found = categories.find((c) => filters.categories.includes(c.name));
    return found?.id;
  })();

  const brandId = (() => {
    if (filters.brands.length === 0 || !brands) return undefined;
    const found = brands.find((b) => filters.brands.includes(b.name));
    return found?.id;
  })();

  const apiSort = filters.sort === "relevance" ? undefined : filters.sort;

  const { data, isLoading } = useProducts({
    search: query || undefined,
    page,
    limit: PAGE_SIZE,
    categoryId,
    brandId,
    minPrice: filters.priceRange[0] > 0 ? filters.priceRange[0] : undefined,
    maxPrice: filters.priceRange[1] < PRICE_MAX ? filters.priceRange[1] : undefined,
    material: filters.materials.length > 0 ? filters.materials[0] : undefined,
    sort: apiSort,
  });

  const products = data?.data ?? [];
  const totalItems = data?.pagination.total ?? 0;
  const totalPages = data?.pagination.totalPages ?? 1;

  const handleClearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }, []);

  const toggleWishlist = useCallback((id: string) => {
    setWishlist((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (inputValue.trim()) {
      setSearchParams({ q: inputValue.trim() });
      setPage(1);
    }
  }

  const hasActiveFilters =
    filters.categories.length > 0 ||
    filters.materials.length > 0 ||
    filters.brands.length > 0 ||
    filters.priceRange[0] > 0 ||
    filters.priceRange[1] < PRICE_MAX;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* ── Top bar ── */}
      <div className="border-b border-border px-4 md:px-8 py-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          {/* Search input */}
          <form onSubmit={handleSearch} className="relative flex-1 max-w-xl w-full">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Tìm kiếm trang sức..."
              className="pl-9 h-10 focus-visible:ring-[hsl(var(--gold))] focus-visible:border-[hsl(var(--gold))]"
            />
          </form>

          {/* Results count */}
          <p className="text-sm text-muted-foreground whitespace-nowrap shrink-0">
            {isLoading ? (
              <Skeleton className="h-4 w-40 inline-block" />
            ) : (
              <>
                <span className="font-medium text-foreground">{totalItems}</span>{" "}
                kết quả
                {query && <> cho &ldquo;<span className="font-medium text-foreground">{query}</span>&rdquo;</>}
              </>
            )}
          </p>

          {/* Sort */}
          <Select
            value={filters.sort}
            onValueChange={(v) => {
              setFilters((f) => ({ ...f, sort: v as SearchFilters["sort"] }));
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 w-48 shrink-0 text-sm">
              <SelectValue placeholder="Sắp xếp theo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="relevance">Liên quan nhất</SelectItem>
              <SelectItem value="price_asc">Giá: Thấp đến cao</SelectItem>
              <SelectItem value="price_desc">Giá: Cao đến thấp</SelectItem>
              <SelectItem value="newest">Mới nhất</SelectItem>
            </SelectContent>
          </Select>

          {/* Mobile filters trigger */}
          <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "lg:hidden shrink-0 gap-2",
                  hasActiveFilters && "border-[hsl(var(--gold))] text-[hsl(var(--gold))]",
                )}
              >
                <SlidersHorizontal size={14} />
                Bộ lọc
                {hasActiveFilters && (
                  <span
                    className="h-4 w-4 rounded-full text-[10px] flex items-center justify-center text-white"
                    style={{ background: "hsl(var(--gold))" }}
                  >
                    ·
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 overflow-y-auto">
              <SheetHeader className="mb-4">
                <SheetTitle className="font-serif font-normal text-lg">Bộ lọc</SheetTitle>
              </SheetHeader>
              <FilterPanel
                filters={filters}
                onChange={(f) => { setFilters(f); setPage(1); }}
                onClear={handleClearFilters}
                categoryNames={categoryNames}
                brandNames={brandNames}
              />
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* ── Main layout ── */}
      <div className="flex">
        {/* ── Filter sidebar (desktop) ── */}
        <aside className="hidden lg:block w-60 shrink-0 border-r border-border px-6 py-6 min-h-[calc(100vh-120px)]">
          <FilterPanel
            filters={filters}
            onChange={(f) => { setFilters(f); setPage(1); }}
            onClear={handleClearFilters}
            categoryNames={categoryNames}
            brandNames={brandNames}
          />
        </aside>

        {/* ── Product grid ── */}
        <main className="flex-1 px-4 md:px-8 py-6 min-w-0">
          {isLoading ? (
            <SkeletonGrid />
          ) : products.length === 0 ? (
            /* Empty state */
            <div className="flex flex-col items-center py-20 gap-4 text-center">
              <div
                className="h-16 w-16 rounded-full flex items-center justify-center"
                style={{ background: "hsl(var(--gold)/0.1)" }}
              >
                <SearchX size={28} style={{ color: "hsl(var(--gold))" }} />
              </div>
              <p className="font-serif text-lg text-foreground">
                Không tìm thấy sản phẩm{query ? ` cho "${query}"` : ""}
              </p>
              <p className="text-sm text-muted-foreground max-w-xs">
                Hãy thử điều chỉnh bộ lọc hoặc tìm kiếm với từ khóa khác.
              </p>
              {/* Suggestion chips */}
              <div className="flex flex-wrap justify-center gap-2 mt-2">
                {["Nhẫn", "Dây chuyền", "Bông tai", "Vòng tay"].map((sug) => (
                  <button
                    key={sug}
                    onClick={() => {
                      setSearchParams({ q: sug });
                      setInputValue(sug);
                      setPage(1);
                    }}
                    className="px-4 py-1.5 rounded-full border border-border text-sm text-muted-foreground hover:border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))] transition-colors"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    keyword={query}
                    wishlisted={wishlist.has(product.id)}
                    onToggleWishlist={toggleWishlist}
                  />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 mt-12">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Trước
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Trang {page} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Tiếp
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <Separator className="mt-8" />
      <Footer />
    </div>
  );
}
