import { useState, useMemo, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  Heart,
  SearchX,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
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

// ── Types ─────────────────────────────────────────────────────────────────────

interface SearchResult {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  imageUrl: string;
  material: string;
}

interface SearchFilters {
  categories: string[];
  priceRange: [number, number];
  materials: string[];
  brands: string[];
  sort: "relevance" | "price_asc" | "price_desc" | "newest";
}

// ── Constants ─────────────────────────────────────────────────────────────────

const CATEGORIES = ["Rings", "Necklaces", "Bracelets", "Earrings", "Anklets"];
const MATERIALS  = ["Gold", "Silver", "Rose Gold", "Stainless Steel", "Pearl"];
const BRANDS     = ["Linea", "Aurelius", "Lumière", "Soleil"];
const PRICE_MAX  = 5_000_000;
const PAGE_SIZE  = 12;

const MOCK_PRODUCTS: SearchResult[] = [
  { id: "p01", name: "Halo Diamond Ring",        brand: "Linea",    category: "Rings",     price: 2_850_000, imageUrl: "/rings-collection.png",    material: "Gold" },
  { id: "p02", name: "Eclipse Drop Earrings",    brand: "Aurelius", category: "Earrings",  price: 1_200_000, imageUrl: "/earrings-collection.png",  material: "Silver" },
  { id: "p03", name: "Arcus Gold Bracelet",      brand: "Linea",    category: "Bracelets", price: 1_650_000, imageUrl: "/arcus-bracelet.png",        material: "Gold" },
  { id: "p04", name: "Span Link Bracelet",       brand: "Lumière",  category: "Bracelets", price: 980_000,   imageUrl: "/span-bracelet.png",         material: "Stainless Steel" },
  { id: "p05", name: "Organic Pearl Earrings",   brand: "Soleil",   category: "Earrings",  price: 760_000,   imageUrl: "/earrings-collection.png",   material: "Pearl" },
  { id: "p06", name: "Solitaire Rose Gold Ring", brand: "Aurelius", category: "Rings",     price: 3_100_000, imageUrl: "/rings-collection.png",       material: "Rose Gold" },
  { id: "p07", name: "Thin Stack Ring Set",      brand: "Linea",    category: "Rings",     price: 550_000,   imageUrl: "/rings-collection.png",       material: "Gold" },
  { id: "p08", name: "Serpent Chain Necklace",   brand: "Lumière",  category: "Necklaces", price: 1_450_000, imageUrl: "/earrings-collection.png",   material: "Silver" },
  { id: "p09", name: "Pavé Diamond Band",        brand: "Linea",    category: "Rings",     price: 4_200_000, imageUrl: "/rings-collection.png",       material: "Gold" },
  { id: "p10", name: "Circular Coin Necklace",   brand: "Soleil",   category: "Necklaces", price: 890_000,   imageUrl: "/earrings-collection.png",   material: "Gold" },
  { id: "p11", name: "Tennis Bracelet",          brand: "Aurelius", category: "Bracelets", price: 3_500_000, imageUrl: "/arcus-bracelet.png",         material: "Gold" },
  { id: "p12", name: "Delicate Anklet Chain",    brand: "Linea",    category: "Anklets",   price: 420_000,   imageUrl: "/span-bracelet.png",          material: "Silver" },
  { id: "p13", name: "Bezel Set Ring",           brand: "Lumière",  category: "Rings",     price: 1_800_000, imageUrl: "/rings-collection.png",       material: "Rose Gold" },
  { id: "p14", name: "Chandelier Earrings",      brand: "Soleil",   category: "Earrings",  price: 2_100_000, imageUrl: "/earrings-collection.png",   material: "Gold" },
  { id: "p15", name: "Link Chain Bracelet",      brand: "Linea",    category: "Bracelets", price: 780_000,   imageUrl: "/span-bracelet.png",          material: "Stainless Steel" },
  { id: "p16", name: "Infinity Pendant Necklace",brand: "Aurelius", category: "Necklaces", price: 1_350_000, imageUrl: "/earrings-collection.png",   material: "Gold" },
  { id: "p17", name: "Bar Stud Earrings",        brand: "Lumière",  category: "Earrings",  price: 650_000,   imageUrl: "/earrings-collection.png",   material: "Silver" },
  { id: "p18", name: "Cuff Ring Silver",         brand: "Soleil",   category: "Rings",     price: 490_000,   imageUrl: "/rings-collection.png",       material: "Silver" },
  { id: "p19", name: "Gold Anklet Bell",         brand: "Linea",    category: "Anklets",   price: 360_000,   imageUrl: "/span-bracelet.png",          material: "Gold" },
  { id: "p20", name: "Cluster Pearl Ring",       brand: "Aurelius", category: "Rings",     price: 2_200_000, imageUrl: "/rings-collection.png",       material: "Pearl" },
  { id: "p21", name: "Snake Chain Necklace",     brand: "Lumière",  category: "Necklaces", price: 1_100_000, imageUrl: "/earrings-collection.png",   material: "Stainless Steel" },
  { id: "p22", name: "Hoop Earrings Classic",    brand: "Soleil",   category: "Earrings",  price: 870_000,   imageUrl: "/earrings-collection.png",   material: "Gold" },
  { id: "p23", name: "Twisted Rope Bracelet",    brand: "Linea",    category: "Bracelets", price: 1_290_000, imageUrl: "/arcus-bracelet.png",         material: "Rose Gold" },
  { id: "p24", name: "Diamond Tennis Necklace",  brand: "Aurelius", category: "Necklaces", price: 4_800_000, imageUrl: "/earrings-collection.png",   material: "Gold" },
];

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
}

function FilterPanel({ filters, onChange, onClear }: FilterPanelProps) {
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
            Category
          </AccordionTrigger>
          <AccordionContent className="pb-3 space-y-2">
            {CATEGORIES.map((cat) => (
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
            Price Range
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
            Material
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
            Brand
          </AccordionTrigger>
          <AccordionContent className="pb-3 space-y-2">
            {BRANDS.map((brand) => (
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
        Clear All Filters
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
  product: SearchResult;
  keyword: string;
  wishlisted: boolean;
  onToggleWishlist: (id: string) => void;
}

function ProductCard({ product, keyword, wishlisted, onToggleWishlist }: ProductCardProps) {
  const navigate = useNavigate();
  return (
    <div
      className="group cursor-pointer"
      onClick={() => navigate(`/product/${product.id}`)}
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        <img
          src={product.imageUrl}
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
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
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
          {product.brand}
        </p>
        <p className="text-sm font-medium text-foreground leading-snug group-hover:text-[hsl(var(--gold))] transition-colors">
          {highlightKeyword(product.name, keyword)}
        </p>
        <p
          className="text-sm font-medium mt-1"
          style={{ color: "hsl(var(--gold))" }}
        >
          {formatVND(product.price)}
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
  const [loading, setLoading]   = useState(true);
  const [page, setPage]          = useState(1);
  const [inputValue, setInputValue] = useState(query);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Simulate loading on mount / query change
  useEffect(() => {
    setLoading(true);
    setPage(1);
    const t = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(t);
  }, [query]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [filters]);

  const handleClearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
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
    }
  }

  // ── Derived: filtered + sorted + paginated ─────────────────────────────────
  const filtered = useMemo(() => {
    let results = MOCK_PRODUCTS;

    // Keyword filter
    if (query.trim()) {
      const q = query.toLowerCase();
      results = results.filter(
        (p) => p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || p.category.toLowerCase().includes(q),
      );
    }

    // Category
    if (filters.categories.length > 0) {
      results = results.filter((p) => filters.categories.includes(p.category));
    }
    // Price
    results = results.filter(
      (p) => p.price >= filters.priceRange[0] && p.price <= filters.priceRange[1],
    );
    // Material
    if (filters.materials.length > 0) {
      results = results.filter((p) => filters.materials.includes(p.material));
    }
    // Brand
    if (filters.brands.length > 0) {
      results = results.filter((p) => filters.brands.includes(p.brand));
    }

    return results;
  }, [query, filters]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    if (filters.sort === "price_asc")  return arr.sort((a, b) => a.price - b.price);
    if (filters.sort === "price_desc") return arr.sort((a, b) => b.price - a.price);
    if (filters.sort === "newest")     return arr.reverse();
    return arr; // relevance = original order
  }, [filtered, filters.sort]);

  const totalPages  = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paginated   = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
              placeholder="Search jewelry..."
              className="pl-9 h-10 focus-visible:ring-[hsl(var(--gold))] focus-visible:border-[hsl(var(--gold))]"
            />
          </form>

          {/* Results count */}
          <p className="text-sm text-muted-foreground whitespace-nowrap shrink-0">
            {loading ? (
              <Skeleton className="h-4 w-40 inline-block" />
            ) : (
              <>
                <span className="font-medium text-foreground">{filtered.length}</span>{" "}
                result{filtered.length !== 1 ? "s" : ""}
                {query && <> for &ldquo;<span className="font-medium text-foreground">{query}</span>&rdquo;</>}
              </>
            )}
          </p>

          {/* Sort */}
          <Select
            value={filters.sort}
            onValueChange={(v) =>
              setFilters((f) => ({ ...f, sort: v as SearchFilters["sort"] }))
            }
          >
            <SelectTrigger className="h-10 w-48 shrink-0 text-sm">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="relevance">Relevance</SelectItem>
              <SelectItem value="price_asc">Price: Low to High</SelectItem>
              <SelectItem value="price_desc">Price: High to Low</SelectItem>
              <SelectItem value="newest">Newest</SelectItem>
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
                Filters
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
                <SheetTitle className="font-serif font-normal text-lg">Filters</SheetTitle>
              </SheetHeader>
              <FilterPanel
                filters={filters}
                onChange={setFilters}
                onClear={handleClearFilters}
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
            onChange={setFilters}
            onClear={handleClearFilters}
          />
        </aside>

        {/* ── Product grid ── */}
        <main className="flex-1 px-4 md:px-8 py-6 min-w-0">
          {loading ? (
            <SkeletonGrid />
          ) : sorted.length === 0 ? (
            /* Empty state */
            <div className="flex flex-col items-center py-20 gap-4 text-center">
              <div
                className="h-16 w-16 rounded-full flex items-center justify-center"
                style={{ background: "hsl(var(--gold)/0.1)" }}
              >
                <SearchX size={28} style={{ color: "hsl(var(--gold))" }} />
              </div>
              <p className="font-serif text-lg text-foreground">
                No products found{query ? ` for "${query}"` : ""}
              </p>
              <p className="text-sm text-muted-foreground max-w-xs">
                Try adjusting your filters or search with a different keyword.
              </p>
              {/* Suggestion chips */}
              <div className="flex flex-wrap justify-center gap-2 mt-2">
                {["Rings", "Necklaces", "Earrings", "Bracelets"].map((sug) => (
                  <button
                    key={sug}
                    onClick={() => {
                      setSearchParams({ q: sug });
                      setInputValue(sug);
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
                {paginated.map((product) => (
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
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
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
