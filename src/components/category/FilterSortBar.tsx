import SlidersHorizontal from "lucide-react/dist/esm/icons/sliders-horizontal";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Slider } from "@/components/ui/slider";
import { cn, formatVND } from "@/lib/utils";

// ── Types ────────────────────────────────────────────────────────────────────

export interface CategoryFilters {
  categories: string[];
  priceRange: [number, number];
  materials: string[];
}

export const PRICE_MAX = 20_000_000;

export const DEFAULT_FILTERS: CategoryFilters = {
  categories: [],
  priceRange: [0, PRICE_MAX],
  materials: [],
};

export function hasActiveFilters(filters: CategoryFilters): boolean {
  return (
    filters.categories.length > 0 ||
    filters.materials.length > 0 ||
    filters.priceRange[0] > 0 ||
    filters.priceRange[1] < PRICE_MAX
  );
}

// ── Filter Panel ─────────────────────────────────────────────────────────────
// Layout reference: LOLOVIVI (lolovivijewelry.com)
// - Bold section headers, generous vertical spacing
// - Label on LEFT, checkbox on RIGHT
// - Color swatches as standalone circles (no text)
// - Thin separators between accordion sections

export type MaterialOption = { value: string; label: string; colorHex: string | null };

interface FilterPanelProps {
  filters: CategoryFilters;
  onChange: (f: CategoryFilters) => void;
  onClear: () => void;
  categoryOptions: Array<{ id: string; name: string; slug: string }>;
  materialOptions: MaterialOption[];
  currentCategorySlug?: string;
}

function FilterPanel({
  filters,
  onChange,
  onClear,
  categoryOptions,
  materialOptions,
  currentCategorySlug,
}: FilterPanelProps) {
  function toggleArr<K extends "categories" | "materials">(
    key: K,
    value: string,
  ) {
    const arr = filters[key] as string[];
    onChange({
      ...filters,
      [key]: arr.includes(value)
        ? arr.filter((v) => v !== value)
        : [...arr, value],
    });
  }

  // Hide "Jewelry Type" filter when user is already on a specific category page
  const showCategoryFilter = !currentCategorySlug;
  const displayCategories = showCategoryFilter ? categoryOptions : [];

  const active = hasActiveFilters(filters);

  return (
    <div>
      <Accordion
        type="multiple"
        defaultValue={["material", "category", "price"]}
        className="w-full"
      >
        {/* ── Material ── */}
        <AccordionItem value="material" className="border-b border-border/60 py-1">
          <AccordionTrigger className="py-4 hover:no-underline">
            <span className="text-base font-semibold tracking-tight text-foreground">
              Chất liệu
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-4 pb-2">
              {materialOptions.map((mat) => (
                <label
                  key={mat.value}
                  className="flex items-center justify-between cursor-pointer group"
                >
                  <span className="flex items-center gap-2.5">
                    {mat.colorHex && (
                      <span
                        className="inline-block h-4 w-4 rounded-full border border-border/60 shrink-0"
                        style={{ backgroundColor: mat.colorHex }}
                      />
                    )}
                    <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                      {mat.label}
                    </span>
                  </span>
                  <Checkbox
                    checked={filters.materials.includes(mat.value)}
                    onCheckedChange={() => toggleArr("materials", mat.value)}
                    className="h-[18px] w-[18px] rounded border-muted-foreground/40 data-[state=checked]:bg-foreground data-[state=checked]:border-foreground"
                  />
                </label>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* ── Category (Jewelry Type) ── */}
        {displayCategories.length > 0 && (
          <AccordionItem value="category" className="border-b border-border/60 py-1">
            <AccordionTrigger className="py-4 hover:no-underline">
              <span className="text-base font-semibold tracking-tight text-foreground">
                Loại trang sức
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4 pb-2">
                {displayCategories.map((cat) => (
                  <label
                    key={cat.id}
                    className="flex items-center justify-between cursor-pointer group"
                  >
                    <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                      {cat.name}
                    </span>
                    <Checkbox
                      checked={filters.categories.includes(cat.id)}
                      onCheckedChange={() => toggleArr("categories", cat.id)}
                      className="h-[18px] w-[18px] rounded border-muted-foreground/40 data-[state=checked]:bg-foreground data-[state=checked]:border-foreground"
                    />
                  </label>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* ── Price Range ── */}
        <AccordionItem value="price" className="border-b border-border/60 py-1">
          <AccordionTrigger className="py-4 hover:no-underline">
            <span className="text-base font-semibold tracking-tight text-foreground">
              Khoảng giá
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <div className="pb-2 pt-1">
              <Slider
                min={0}
                max={PRICE_MAX}
                step={50_000}
                value={filters.priceRange}
                onValueChange={(v) =>
                  onChange({ ...filters, priceRange: v as [number, number] })
                }
              />
              <p className="text-sm font-medium text-foreground text-center mt-4">
                {formatVND(filters.priceRange[0])} – {formatVND(filters.priceRange[1])}
              </p>
            </div>
          </AccordionContent>
        </AccordionItem>

      </Accordion>

      {/* Clear all — only visible when filters are active */}
      {active && (
        <button
          onClick={onClear}
          className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors mt-6 block"
        >
          Xóa tất cả bộ lọc
        </button>
      )}
    </div>
  );
}

// ── Sidebar (desktop, always visible) ────────────────────────────────────────

interface FilterSortBarProps {
  filters: CategoryFilters;
  onFiltersChange: (f: CategoryFilters) => void;
  onClearFilters: () => void;
  itemCount: number;
  sortBy: string;
  onSortChange: (value: string) => void;
  categoryOptions: Array<{ id: string; name: string; slug: string }>;
  materialOptions: MaterialOption[];
  currentCategorySlug?: string;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export function FilterSidebar({
  filters,
  onFiltersChange,
  onClearFilters,
  categoryOptions,
  materialOptions,
  currentCategorySlug,
}: Pick<
  FilterSortBarProps,
  | "filters"
  | "onFiltersChange"
  | "onClearFilters"
  | "categoryOptions"
  | "materialOptions"
  | "currentCategorySlug"
>) {
  return (
    <aside className="hidden lg:block w-64 shrink-0 border-r border-border/60 px-8 py-8">
      <FilterPanel
        filters={filters}
        onChange={onFiltersChange}
        onClear={onClearFilters}
        categoryOptions={categoryOptions}
        materialOptions={materialOptions}
        currentCategorySlug={currentCategorySlug}
      />
    </aside>
  );
}

// ── Toolbar (sort + count + mobile trigger) ──────────────────────────────────

const FilterSortBar = ({
  filters,
  onFiltersChange,
  onClearFilters,
  itemCount,
  sortBy,
  onSortChange,
  categoryOptions,
  materialOptions,
  currentCategorySlug,
  mobileOpen,
  setMobileOpen,
}: FilterSortBarProps) => {
  const active = hasActiveFilters(filters);

  return (
    <section className="w-full px-4 md:px-8 border-b border-border/60 pb-3 mb-0">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">
          {itemCount} sản phẩm
        </p>

        <div className="flex items-center gap-3">
          {/* Mobile filter trigger */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "lg:hidden shrink-0 gap-2 rounded-none border-muted-foreground/30",
                  active &&
                    "border-foreground text-foreground",
                )}
              >
                <SlidersHorizontal size={14} />
                Bộ lọc
                {active && (
                  <span className="h-1.5 w-1.5 rounded-full bg-foreground" />
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 overflow-y-auto px-8 pt-8">
              <SheetHeader className="mb-6">
                <SheetTitle className="text-lg font-semibold tracking-tight">
                  Bộ lọc
                </SheetTitle>
              </SheetHeader>
              <FilterPanel
                filters={filters}
                onChange={onFiltersChange}
                onClear={onClearFilters}
                categoryOptions={categoryOptions}
                materialOptions={materialOptions}
                currentCategorySlug={currentCategorySlug}
              />
            </SheetContent>
          </Sheet>

          {/* Sort dropdown */}
          <Select value={sortBy} onValueChange={onSortChange}>
            <SelectTrigger className="w-auto border-none bg-transparent text-sm shadow-none rounded-none pr-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-none bg-background">
              <SelectItem value="featured">Nổi bật</SelectItem>
              <SelectItem value="price-low">Giá: Thấp đến cao</SelectItem>
              <SelectItem value="price-high">Giá: Cao đến thấp</SelectItem>
              <SelectItem value="newest">Mới nhất</SelectItem>
              <SelectItem value="name">Tên A-Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </section>
  );
};

export default FilterSortBar;
