import { useState, useMemo } from "react";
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

// ─── Types ────────────────────────────────────────────────────────────────────
interface CompareProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  imageUrl: string;
  material: string;
  color: string;
  weight: number;
  rating: number;
  reviewCount: number;
  stockQuantity: number;
  description: string;
}

// ─── Mock data ─────────────────────────────────────────────────────────────────
const MOCK_PRODUCTS: CompareProduct[] = [
  {
    id: "p1",
    name: "Pantheon Earrings",
    brand: "Linea",
    category: "Earrings",
    price: 3_200_000,
    imageUrl: "/src/assets/pantheon.jpg",
    material: "Sterling Silver, 18k Gold Plating",
    color: "Gold",
    weight: 4.2,
    rating: 4.8,
    reviewCount: 124,
    stockQuantity: 18,
    description:
      "Architectural statement earrings inspired by classical Roman design. Geometric curves catch and reflect light beautifully.",
  },
  {
    id: "p2",
    name: "Eclipse Necklace",
    brand: "Linea",
    category: "Necklaces",
    price: 5_600_000,
    imageUrl: "/src/assets/eclipse.jpg",
    material: "14k Gold",
    color: "Gold",
    weight: 6.8,
    rating: 4.9,
    reviewCount: 87,
    stockQuantity: 9,
    description:
      "A minimalist pendant that plays with negative space. The eclipse silhouette creates dramatic shadow effects under light.",
  },
  {
    id: "p3",
    name: "Halo Ring",
    brand: "Linea",
    category: "Rings",
    price: 4_100_000,
    imageUrl: "/src/assets/halo.jpg",
    material: "Sterling Silver",
    color: "Silver",
    weight: 3.5,
    rating: 4.7,
    reviewCount: 203,
    stockQuantity: 0,
    description:
      "A sculptural band ring featuring a delicate halo silhouette. Smooth polished finish with a comfortable fit.",
  },
  {
    id: "p4",
    name: "Arcus Bracelet",
    brand: "Linea",
    category: "Bracelets",
    price: 2_900_000,
    imageUrl: "/public/arcus-bracelet.png",
    material: "Rose Gold Vermeil",
    color: "Rose Gold",
    weight: 8.1,
    rating: 4.6,
    reviewCount: 56,
    stockQuantity: 22,
    description:
      "A fluid arc cuff that wraps elegantly around the wrist. Inspired by architectural arches in modern design.",
  },
  {
    id: "p5",
    name: "Shadowline Ring",
    brand: "Linea",
    category: "Rings",
    price: 3_500_000,
    imageUrl: "/src/assets/shadowline.jpg",
    material: "Blackened Sterling Silver",
    color: "Black",
    weight: 4.0,
    rating: 4.5,
    reviewCount: 41,
    stockQuantity: 14,
    description:
      "An edgy statement ring with a deep matte black finish. The geometric profile creates dramatic shadow lines.",
  },
  {
    id: "p6",
    name: "Oblique Earrings",
    brand: "Linea",
    category: "Earrings",
    price: 2_700_000,
    imageUrl: "/src/assets/oblique.jpg",
    material: "Sterling Silver",
    color: "Silver",
    weight: 2.8,
    rating: 4.4,
    reviewCount: 78,
    stockQuantity: 31,
    description:
      "Asymmetric diagonal drop earrings with a brushed silver finish. Light enough for all-day wear.",
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const COLOR_SWATCHES: Record<string, string> = {
  Gold: "hsl(36 47% 61%)",
  Silver: "#A8A8A8",
  "Rose Gold": "#E8A49C",
  Black: "#1A1A1A",
  White: "#F5F5F5",
};

function formatVND(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(n);
}

function StarRow({ rating }: { rating: number }) {
  const filled = Math.round(rating);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={`w-3 h-3 ${s <= filled ? "text-[hsl(var(--gold))]" : "text-muted-foreground/30"}`}
        >
          <path
            fillRule="evenodd"
            d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z"
            clipRule="evenodd"
          />
        </svg>
      ))}
      <span className="text-xs text-muted-foreground ml-0.5">{rating}/5</span>
    </div>
  );
}

// ─── Attribute definitions ────────────────────────────────────────────────────
type AttrRenderer = (p: CompareProduct) => React.ReactNode;

const ATTRIBUTES: { key: string; label: string; render: AttrRenderer }[] = [
  { key: "brand", label: "Thương hiệu", render: (p) => p.brand },
  {
    key: "category",
    label: "Danh mục",
    render: (p) => <Badge variant="outline">{p.category}</Badge>,
  },
  { key: "material", label: "Chất liệu", render: (p) => p.material },
  {
    key: "color",
    label: "Màu sắc",
    render: (p) => (
      <div className="flex items-center gap-2">
        <span
          className="w-4 h-4 rounded-full inline-block border border-border flex-shrink-0"
          style={{ background: COLOR_SWATCHES[p.color] ?? p.color }}
        />
        <span>{p.color}</span>
      </div>
    ),
  },
  { key: "weight", label: "Trọng lượng", render: (p) => `${p.weight}g` },
  {
    key: "rating",
    label: "Đánh giá",
    render: (p) => <StarRow rating={p.rating} />,
  },
  {
    key: "reviews",
    label: "Nhận xét",
    render: (p) => `${p.reviewCount} nhận xét`,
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
        {p.description}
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
        className="mt-2 bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))] hover:bg-[hsl(var(--gold))]/90 rounded-xl px-6"
      >
        <Plus className="w-4 h-4 mr-2" />
        Thêm sản phẩm đầu tiên
      </Button>
    </div>
  );
}

// ─── Compare page ─────────────────────────────────────────────────────────────
export default function Compare() {
  const [selected, setSelected] = useState<CompareProduct[]>([
    MOCK_PRODUCTS[0],
    MOCK_PRODUCTS[1],
  ]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const removeProduct = (id: string) =>
    setSelected((prev) => prev.filter((p) => p.id !== id));

  const addProduct = (product: CompareProduct) => {
    if (selected.length >= 4) return;
    if (selected.some((p) => p.id === product.id)) return;
    setSelected((prev) => [...prev, product]);
    setDialogOpen(false);
    setSearchQuery("");
  };

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return MOCK_PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [searchQuery]);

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
                    {selected.map((product) => (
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
                            src={product.imageUrl}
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
                          <p className="text-sm font-medium text-[hsl(var(--gold))]">
                            {formatVND(product.price)}
                          </p>

                          {/* Add to Cart */}
                          <Button
                            size="sm"
                            className="w-full bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))] hover:bg-[hsl(var(--gold))]/90 rounded-lg text-xs"
                          >
                            Thêm vào giỏ
                          </Button>
                        </div>
                      </TableHead>
                    ))}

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
                      className={idx % 2 === 0 ? "bg-background" : "bg-muted/40"}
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
                            className="w-full h-full min-h-[320px] flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-[hsl(var(--gold))]/50 hover:border-[hsl(var(--gold))] hover:bg-[hsl(var(--gold))]/5 transition-colors group"
                          >
                            <div className="w-12 h-12 rounded-full bg-[hsl(var(--gold))]/10 flex items-center justify-center group-hover:bg-[hsl(var(--gold))]/20 transition-colors">
                              <Plus
                                className="w-6 h-6 text-[hsl(var(--gold))]"
                                strokeWidth={1.5}
                              />
                            </div>
                            <span className="text-sm font-medium text-[hsl(var(--gold))]">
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
              <CommandEmpty>Không tìm thấy sản phẩm.</CommandEmpty>
              <CommandGroup>
                {filteredCandidates.map((product) => {
                  const isAdded = selected.some((p) => p.id === product.id);
                  return (
                    <CommandItem
                      key={product.id}
                      onSelect={() => !isAdded && addProduct(product)}
                      disabled={isAdded}
                      className="px-4 py-3 data-[selected=true]:bg-[hsl(var(--gold))]/8 cursor-pointer aria-disabled:opacity-60 aria-disabled:cursor-not-allowed"
                    >
                      <div className="flex items-center gap-3 w-full">
                        <img
                          src={product.imageUrl}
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
                            {formatVND(product.price)}
                          </p>
                        </div>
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
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </div>
  );
}
