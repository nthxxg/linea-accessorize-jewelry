import { useState, useEffect, useMemo, useRef } from "react";
import { Search, X, Clock, Folder, TrendingUp } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { useSearchHistory } from "@/hooks/useSearchHistory";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SearchSuggestion {
  id: string;
  type: "product" | "category" | "popular";
  name: string;
  brand?: string;
  price?: number;
  imageUrl?: string;
  slug?: string;
  productCount?: number;
}

interface SearchAutocompleteProps {
  onClose: () => void;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_PRODUCTS: SearchSuggestion[] = [
  { id: "p1", type: "product", name: "Arcus Gold Ring", brand: "Linea", price: 4200000, imageUrl: "/arcus-bracelet.png", slug: "arcus-gold-ring" },
  { id: "p2", type: "product", name: "Pearl Drop Earrings", brand: "Linea", price: 2800000, imageUrl: "/earrings-collection.png", slug: "pearl-drop-earrings" },
  { id: "p3", type: "product", name: "Span Silver Bracelet", brand: "Linea", price: 3100000, imageUrl: "/span-bracelet.png", slug: "span-silver-bracelet" },
  { id: "p4", type: "product", name: "Rose Gold Solitaire Ring", brand: "Elara", price: 6500000, imageUrl: "/rings-collection.png", slug: "rose-gold-solitaire" },
  { id: "p5", type: "product", name: "Diamond Hoop Earrings", brand: "Elara", price: 8900000, imageUrl: "/earrings-collection.png", slug: "diamond-hoop-earrings" },
  { id: "p6", type: "product", name: "Organic Pearl Necklace", brand: "Linea", price: 5200000, imageUrl: "/arcus-bracelet.png", slug: "organic-pearl-necklace" },
  { id: "p7", type: "product", name: "Gold Chain Bracelet", brand: "Seraph", price: 3900000, imageUrl: "/span-bracelet.png", slug: "gold-chain-bracelet" },
  { id: "p8", type: "product", name: "Vintage Crystal Pendant", brand: "Seraph", price: 2400000, imageUrl: "/rings-collection.png", slug: "vintage-crystal-pendant" },
];

const MOCK_CATEGORIES: SearchSuggestion[] = [
  { id: "c1", type: "category", name: "Nhẫn", slug: "rings", productCount: 48 },
  { id: "c2", type: "category", name: "Bông Tai", slug: "earrings", productCount: 62 },
  { id: "c3", type: "category", name: "Vòng Tay", slug: "bracelets", productCount: 35 },
  { id: "c4", type: "category", name: "Dây Chuyền", slug: "necklaces", productCount: 41 },
  { id: "c5", type: "category", name: "Đồng Hồ", slug: "watches", productCount: 17 },
];

const POPULAR_TERMS: SearchSuggestion[] = [
  { id: "pop1", type: "popular", name: "Nhẫn Vàng" },
  { id: "pop2", type: "popular", name: "Dây Chuyền Ngọc Trai" },
  { id: "pop3", type: "popular", name: "Bông Tai Kim Cương" },
  { id: "pop4", type: "popular", name: "Nhẫn Cưới" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatVND(n: number) {
  return "₫" + n.toLocaleString("en-US");
}

function Highlight({ text, keyword }: { text: string; keyword: string }) {
  if (!keyword.trim()) return <span>{text}</span>;
  const regex = new RegExp(`(${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  const parts = text.split(regex);
  return (
    <span>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <span key={i} className="text-gold font-medium">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  );
}

function SkeletonRows() {
  return (
    <div className="px-2 py-1 space-y-2">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 px-2 py-1">
          <div className="w-10 h-10 rounded bg-muted animate-pulse shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 bg-muted animate-pulse rounded w-3/4" />
            <div className="h-2.5 bg-muted animate-pulse rounded w-1/2" />
          </div>
          <div className="h-3 bg-muted animate-pulse rounded w-16" />
        </div>
      ))}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function SearchAutocomplete({ onClose }: SearchAutocompleteProps) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const { history, addSearch, removeSearch, clearHistory } = useSearchHistory();

  // Debounce
  useEffect(() => {
    if (!query) {
      setDebouncedQuery("");
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const t = setTimeout(() => {
      setDebouncedQuery(query);
      setIsLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  // Click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  // Filtered results
  const filteredProducts = useMemo(() => {
    if (!debouncedQuery) return [];
    const q = debouncedQuery.toLowerCase();
    return MOCK_PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.brand && p.brand.toLowerCase().includes(q))
    );
  }, [debouncedQuery]);

  const filteredCategories = useMemo(() => {
    if (!debouncedQuery) return [];
    const q = debouncedQuery.toLowerCase();
    return MOCK_CATEGORIES.filter((c) => c.name.toLowerCase().includes(q));
  }, [debouncedQuery]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && query.trim()) {
      addSearch(query.trim());
      console.log("Search for", query.trim());
    }
    if (e.key === "Escape") {
      onClose();
    }
  };

  const handlePopularClick = (term: string) => {
    setQuery(term);
    addSearch(term);
    console.log("Search for", term);
  };

  const handleHistoryClick = (term: string) => {
    setQuery(term);
  };

  const handleProductSelect = (product: SearchSuggestion) => {
    addSearch(product.name);
    console.log("Navigate to product", product.id);
    onClose();
  };

  const handleCategorySelect = (cat: SearchSuggestion) => {
    console.log("Navigate to category", cat.slug);
    onClose();
  };

  const showEmpty =
    !isLoading &&
    debouncedQuery &&
    filteredProducts.length === 0 &&
    filteredCategories.length === 0;

  const showResults = !isLoading && debouncedQuery;

  return (
    <div
      ref={wrapperRef}
      className="absolute top-full left-0 right-0 bg-nav border-b border-border z-50 shadow-md"
    >
      <div className="max-w-2xl mx-auto px-6 py-5">
        <Command shouldFilter={false} className="bg-transparent">

          {/* ── Input row ── */}
          <div className="flex items-center border border-border rounded-xl h-12 px-4 focus-within:border-gold transition-colors bg-background">
            <Search size={18} className="text-muted-foreground mr-3 shrink-0" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Tìm kiếm trang sức, danh mục..."
              className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="text-muted-foreground hover:text-foreground transition-colors ml-2"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* ── Dropdown list ── */}
          <CommandList className="max-h-[400px] mt-2">

            {/* Skeleton */}
            {isLoading && query && <SkeletonRows />}

            {/* Empty state */}
            {showEmpty && (
              <CommandEmpty className="py-8 text-center">
                <p className="text-sm text-foreground">Không tìm thấy kết quả cho &ldquo;{debouncedQuery}&rdquo;</p>
                <p className="text-xs text-muted-foreground mt-1">Thử từ khóa khác</p>
              </CommandEmpty>
            )}

            {/* Recent Searches — only when input is empty */}
            {!query && history.length > 0 && (
              <CommandGroup
                heading={
                  <div className="flex items-center justify-between w-full pr-1">
                    <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Tìm Kiếm Gần Đây</span>
                    <button
                      onClick={clearHistory}
                      className="text-xs text-gold hover:text-gold/80 transition-colors font-normal"
                    >
                      Xóa tất cả
                    </button>
                  </div>
                }
              >
                {history.map((term) => (
                  <CommandItem
                    key={term}
                    value={`recent-${term}`}
                    onSelect={() => handleHistoryClick(term)}
                    className="flex items-center gap-3 py-2 data-[selected=true]:bg-gold/10 cursor-pointer group"
                  >
                    <Clock size={15} className="text-muted-foreground shrink-0" />
                    <span className="flex-1 text-sm text-foreground">{term}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeSearch(term);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                      aria-label={`Remove ${term}`}
                    >
                      <X size={14} />
                    </button>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Products */}
            {showResults && filteredProducts.length > 0 && (
              <CommandGroup heading="Sản Phẩm">
                {filteredProducts.slice(0, 5).map((p) => (
                  <CommandItem
                    key={p.id}
                    value={`product-${p.id}`}
                    onSelect={() => handleProductSelect(p)}
                    className="flex items-center gap-3 py-2 data-[selected=true]:bg-gold/10 cursor-pointer"
                  >
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-10 h-10 rounded object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground leading-tight">
                        <Highlight text={p.name} keyword={debouncedQuery} />
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">{p.brand}</p>
                    </div>
                    <span className="text-sm font-medium text-gold shrink-0">
                      {formatVND(p.price!)}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Categories */}
            {showResults && filteredCategories.length > 0 && (
              <CommandGroup heading="Danh Mục">
                {filteredCategories.slice(0, 3).map((c) => (
                  <CommandItem
                    key={c.id}
                    value={`category-${c.id}`}
                    onSelect={() => handleCategorySelect(c)}
                    className="flex items-center gap-3 py-2 data-[selected=true]:bg-gold/10 cursor-pointer"
                  >
                    <Folder size={16} className="text-muted-foreground shrink-0" />
                    <span className="flex-1 text-sm text-foreground">
                      <Highlight text={c.name} keyword={debouncedQuery} />
                    </span>
                    <Badge variant="outline" className="text-xs text-muted-foreground">
                      {c.productCount}
                    </Badge>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Popular Searches — always shown */}
            {!isLoading && (
              <CommandGroup heading="Tìm Kiếm Phổ Biến">
                {POPULAR_TERMS.map((t) => (
                  <CommandItem
                    key={t.id}
                    value={`popular-${t.id}`}
                    onSelect={() => handlePopularClick(t.name)}
                    className="flex items-center gap-3 py-2 data-[selected=true]:bg-gold/10 cursor-pointer"
                  >
                    <TrendingUp size={16} className="text-muted-foreground shrink-0" />
                    <span className="text-sm text-foreground">{t.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

          </CommandList>

          {/* Footer */}
          {debouncedQuery && (
            <div className="border-t border-border mt-1 px-3 py-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              Nhấn{" "}
              <kbd className="bg-muted border border-border rounded px-1.5 py-0.5 text-gold font-mono text-[11px]">
                Enter
              </kbd>{" "}
              để tìm kiếm &ldquo;{debouncedQuery}&rdquo;
            </div>
          )}

        </Command>
      </div>
    </div>
  );
}
