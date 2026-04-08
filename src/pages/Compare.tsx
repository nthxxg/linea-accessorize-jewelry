import { useState, useMemo } from "react";
import { formatVND } from "@/lib/utils";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import Scale from "lucide-react/dist/esm/icons/scale";
import Plus from "lucide-react/dist/esm/icons/plus";
import X from "lucide-react/dist/esm/icons/x";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import { useProducts } from "@/hooks/useProductQueries";
import { productService } from "@/services/productService";
import { useCartStore } from "@/stores/cartStore";
import { toast } from "sonner";
import type { Product } from "@/types/api.types";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const COLOR_SWATCHES: Record<string, string> = {
  Gold: "hsl(36 47% 61%)",
  Silver: "#A8A8A8",
  "Rose Gold": "#E8A49C",
  Black: "#1A1A1A",
  White: "#F5F5F5",
};

// ─── Attribute definitions ────────────────────────────────────────────────────
type AttrRenderer = (p: Product) => React.ReactNode;

const ATTRIBUTES: { key: string; label: string; render: AttrRenderer }[] = [
  {
    key: "category",
    label: "Danh mục",
    render: (p) => <Badge variant="outline">{p.category?.name ?? "—"}</Badge>,
  },
  {
    key: "material",
    label: "Chất liệu",
    render: (p) => p.materials?.map((m) => m.label).join(", ") || "—",
  },
  {
    key: "color",
    label: "Màu sắc",
    render: (p) => {
      const colors = p.materials?.filter((m) => m.colorHex);
      if (!colors || colors.length === 0) return "—";
      return (
        <div className="flex items-center gap-2 flex-wrap">
          {colors.map((m) => (
            <span key={m.id} className="flex items-center gap-1">
              <span
                className="w-4 h-4 rounded-full inline-block border border-border flex-shrink-0"
                style={{ background: m.colorHex ?? undefined }}
              />
              <span className="text-xs">{m.label}</span>
            </span>
          ))}
        </div>
      );
    },
  },
  {
    key: "weight",
    label: "Trọng lượng",
    render: (p) => (p.weight ? `${p.weight}g` : "—"),
  },
  {
    key: "stock",
    label: "Tồn kho",
    render: (p) =>
      p.stockQuantity > 0 ? (
        <span className="text-green-600 font-medium text-sm">Còn hàng</span>
      ) : (
        <span className="text-red-500 font-medium text-sm">Hết hàng</span>
      ),
  },
  {
    key: "description",
    label: "Mô tả",
    render: (p) => (
      <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
        {p.description ?? "—"}
      </p>
    ),
  },
];

// ─── Empty State ──────────────────────────────────────────────────────────────
function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
      <Scale className="w-16 h-16 text-muted-foreground/40" strokeWidth={1} />
      <h2 className="font-serif text-2xl text-foreground">Bắt đầu so sánh</h2>
      <p className="text-muted-foreground text-sm max-w-xs">
        Thêm sản phẩm để so sánh các tính năng cạnh nhau
      </p>
      <Button
        onClick={onAdd}
        className="mt-2 bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90 rounded-xl px-6"
      >
        <Plus className="w-4 h-4 mr-2" />
        Thêm sản phẩm đầu tiên
      </Button>
    </div>
  );
}

// ─── Compare page ─────────────────────────────────────────────────────────────
export default function Compare() {
  const [selected, setSelected] = useState<Product[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const addItem = useCartStore((s) => s.addItem);

  // Live search for add dialog
  const { data: searchResults, isLoading: searchLoading } = useProducts(
    searchQuery ? { search: searchQuery, limit: 10 } : undefined,
  );

  const filteredCandidates = useMemo(() => {
    if (!searchResults?.data) return [];
    return searchResults.data;
  }, [searchResults]);

  const removeProduct = (id: string) =>
    setSelected((prev) => prev.filter((p) => p.id !== id));

  const addProduct = async (slug: string, id: string) => {
    if (selected.length >= 4) return;
    if (selected.some((p) => p.id === id)) return;

    setLoadingSlug(slug);
    try {
      const full = await productService.getProduct(slug);
      setSelected((prev) => [...prev, full]);
      setDialogOpen(false);
      setSearchQuery("");
    } catch {
      toast.error("Không thể tải thông tin sản phẩm");
    } finally {
      setLoadingSlug(null);
    }
  };

  const handleAddToCart = (product: Product) => {
    // For variant products, navigate to product page for selection
    if (product.hasVariants) {
      window.location.href = `/san-pham/${product.slug}`;
      return;
    }

    const primaryImage = product.images?.find((img) => img.isPrimary);
    const imageUrl = primaryImage?.url ?? product.images?.[0]?.url ?? "/placeholder.svg";

    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      sku: product.sku ?? null,
      price: product.price,
      discountPrice: product.discountPrice ?? null,
      image: imageUrl,
      category: product.category?.name ?? "",
      maxStock: product.stockQuantity,
    });
    toast.success("Đã thêm vào giỏ hàng");
  };

  const canAddMore = selected.length < 4;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {/* Page heading */}
        <div className="mb-8">
          <h1 className="font-serif text-3xl text-foreground mb-2">
            So sánh sản phẩm
          </h1>
          <p className="text-muted-foreground text-sm">
            Chọn tối đa 4 sản phẩm để so sánh cạnh nhau
          </p>
        </div>

        {selected.length === 0 ? (
          <EmptyState onAdd={() => setDialogOpen(true)} />
        ) : (
          <Card className="rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                {/* ── Product header row ── */}
                <TableHeader>
                  <TableRow className="bg-background hover:bg-background border-b border-border">
                    {/* Sticky label col */}
                    <TableHead className="sticky left-0 z-20 bg-muted w-[180px] min-w-[180px] font-medium text-muted-foreground text-xs uppercase tracking-wide border-r border-border">
                      Sản phẩm
                    </TableHead>

                    {/* Product cols */}
                    {selected.map((product) => {
                      const primaryImage = product.images?.find(
                        (img) => img.isPrimary,
                      );
                      const imageUrl =
                        primaryImage?.url ??
                        product.images?.[0]?.url ??
                        "/placeholder.svg";
                      const displayPrice =
                        product.discountPrice ?? product.price;

                      return (
                        <TableHead
                          key={product.id}
                          className="w-[220px] min-w-[220px] p-4 align-top border-r border-border last:border-r-0"
                        >
                          <div className="relative flex flex-col items-center gap-3 pt-2">
                            {/* Remove button */}
                            <button
                              onClick={() => removeProduct(product.id)}
                              className="absolute -top-1 right-0 w-7 h-7 flex items-center justify-center rounded-full text-muted-foreground hover:text-red-500 hover:bg-red-50 transition-colors"
                              aria-label={`Xóa ${product.name}`}
                            >
                              <X size={14} />
                            </button>

                            {/* Image */}
                            <img
                              src={imageUrl}
                              alt={product.name}
                              className="w-[120px] h-[120px] rounded-xl object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src =
                                  "/placeholder.svg";
                              }}
                            />

                            {/* Name */}
                            <p className="font-semibold text-sm text-foreground line-clamp-2 text-center leading-snug">
                              {product.name}
                            </p>

                            {/* Price */}
                            <p className="text-sm font-medium text-[hsl(var(--brand))]">
                              {formatVND(displayPrice)}
                            </p>

                            {/* Add to Cart */}
                            <Button
                              size="sm"
                              className="w-full bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90 rounded-lg text-xs"
                              disabled={product.stockQuantity <= 0}
                              onClick={() => handleAddToCart(product)}
                            >
                              {product.stockQuantity <= 0
                                ? "Hết hàng"
                                : "Thêm vào giỏ"}
                            </Button>
                          </div>
                        </TableHead>
                      );
                    })}

                    {/* Add product column header */}
                    {canAddMore && (
                      <TableHead className="w-[220px] min-w-[220px] p-4">
                        <div className="h-full" />
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {ATTRIBUTES.map((attr, idx) => (
                    <TableRow
                      key={attr.key}
                      className={
                        idx % 2 === 0 ? "bg-background" : "bg-muted/40"
                      }
                    >
                      {/* Sticky label */}
                      <TableCell className="sticky left-0 z-10 font-medium text-sm text-muted-foreground border-r border-border w-[180px] min-w-[180px] bg-inherit">
                        {attr.label}
                      </TableCell>

                      {/* Product values */}
                      {selected.map((product) => (
                        <TableCell
                          key={product.id}
                          className="text-sm text-foreground border-r border-border last:border-r-0 w-[220px] min-w-[220px]"
                        >
                          {attr.render(product)}
                        </TableCell>
                      ))}

                      {/* Add product filler cell (only in first attr row) */}
                      {canAddMore && idx === 0 && (
                        <TableCell
                          rowSpan={ATTRIBUTES.length + 1}
                          className="w-[220px] min-w-[220px] align-middle p-4"
                        >
                          <button
                            onClick={() => setDialogOpen(true)}
                            className="w-full h-full min-h-[320px] flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-[hsl(var(--brand))]/50 hover:border-[hsl(var(--brand))] hover:bg-[hsl(var(--brand))]/5 transition-colors group"
                          >
                            <div className="w-12 h-12 rounded-full bg-[hsl(var(--brand))]/10 flex items-center justify-center group-hover:bg-[hsl(var(--brand))]/20 transition-colors">
                              <Plus
                                className="w-6 h-6 text-[hsl(var(--brand))]"
                                strokeWidth={1.5}
                              />
                            </div>
                            <span className="text-sm font-medium text-[hsl(var(--brand))]">
                              Thêm sản phẩm
                            </span>
                          </button>
                        </TableCell>
                      )}
                      {canAddMore && idx > 0 && null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        )}
      </main>
      <Footer />

      {/* ── Add Product Dialog ── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[480px] p-0 gap-0 rounded-2xl overflow-hidden">
          <DialogHeader className="px-5 pt-5 pb-3">
            <DialogTitle className="font-serif text-lg">
              Thêm sản phẩm để so sánh
            </DialogTitle>
          </DialogHeader>
          <Command shouldFilter={false} className="border-none">
            <CommandInput
              placeholder="Tìm kiếm sản phẩm để so sánh..."
              value={searchQuery}
              onValueChange={setSearchQuery}
            />
            <CommandList className="max-h-[340px]">
              {searchLoading && searchQuery ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={20} className="animate-spin text-muted-foreground" />
                </div>
              ) : (
                <>
                  <CommandEmpty>Không tìm thấy sản phẩm.</CommandEmpty>
                  <CommandGroup>
                    {filteredCandidates.map((product) => {
                      const isAdded = selected.some(
                        (p) => p.id === product.id,
                      );
                      const imageUrl =
                        product.images?.[0]?.url ?? "/placeholder.svg";
                      const isLoadingThis = loadingSlug === product.slug;
                      return (
                        <CommandItem
                          key={product.id}
                          onSelect={() =>
                            !isAdded &&
                            !isLoadingThis &&
                            addProduct(product.slug, product.id)
                          }
                          disabled={isAdded}
                          className="px-4 py-3 data-[selected=true]:bg-[hsl(var(--brand))]/8 cursor-pointer aria-disabled:opacity-60 aria-disabled:cursor-not-allowed"
                        >
                          <div className="flex items-center gap-3 w-full">
                            <img
                              src={imageUrl}
                              alt={product.name}
                              className="w-8 h-8 rounded object-cover flex-shrink-0"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src =
                                  "/placeholder.svg";
                              }}
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-foreground truncate">
                                {product.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatVND(
                                  product.discountPrice ?? product.price,
                                )}
                              </p>
                            </div>
                            {isLoadingThis && (
                              <Loader2
                                size={14}
                                className="animate-spin text-muted-foreground flex-shrink-0"
                              />
                            )}
                            {isAdded && (
                              <Badge
                                variant="outline"
                                className="text-xs flex-shrink-0"
                              >
                                Đang so sánh
                              </Badge>
                            )}
                          </div>
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </div>
  );
}
