import { useState, useMemo, useRef } from "react";
import {
  Plus,
  Search,
  MoreHorizontal,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  Trash2,
  Edit,
  Copy,
  Loader2,
  X,
  Upload,
} from "lucide-react";
import ProductApprovalWorkflow from "@/components/admin/ProductApprovalWorkflow";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  brand: string;
  price: number;
  salePrice?: number;
  stock: number;
  status: "active" | "inactive" | "out_of_stock";
  imageUrl: string;
  description: string;
}

interface Variant {
  id: string;
  size: string;
  material: string;
  additionalPrice: string;
  stock: string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_PRODUCTS: Product[] = [
  { id: "1", name: "Pantheon Earrings",       sku: "LJE-001", category: "Earrings",  brand: "Linea",  price: 2_850_000, stock: 2,  status: "active",       imageUrl: "/earrings-collection.png", description: "Architectural gold earrings inspired by ancient temples." },
  { id: "2", name: "Eclipse Necklace",         sku: "LJN-002", category: "Necklaces", brand: "Linea",  price: 4_200_000, salePrice: 3_780_000, stock: 15, status: "active",  imageUrl: "/rings-collection.png",    description: "Minimalist eclipse pendant with 18K gold fill." },
  { id: "3", name: "Halo Ring",                sku: "LJR-003", category: "Rings",     brand: "Linea",  price: 2_850_000, stock: 7,  status: "active",       imageUrl: "/rings-collection.png",    description: "Delicate halo setting with pavé diamonds." },
  { id: "4", name: "Shadowline Bracelet",      sku: "LJB-004", category: "Bracelets", brand: "Linea",  price: 2_250_000, stock: 0,  status: "out_of_stock", imageUrl: "/arcus-bracelet.png",      description: "Sleek linear bracelet with shadow-casting design." },
  { id: "5", name: "Lintel Pendant",           sku: "LJN-005", category: "Necklaces", brand: "Arcos",  price: 3_000_000, stock: 18, status: "active",       imageUrl: "/span-bracelet.png",       description: "Geometric pendant inspired by architectural lintels." },
  { id: "6", name: "Oblique Cuff",             sku: "LJB-006", category: "Bracelets", brand: "Arcos",  price: 1_950_000, stock: 3,  status: "active",       imageUrl: "/arcus-bracelet.png",      description: "Bold oblique-cut cuff bracelet." },
  { id: "7", name: "Organic Drop Earrings",    sku: "LJE-007", category: "Earrings",  brand: "Linea",  price: 1_650_000, stock: 22, status: "active",       imageUrl: "/earrings-collection.png", description: "Free-form organic drop earrings." },
  { id: "8", name: "Circular Pendant",         sku: "LJN-008", category: "Necklaces", brand: "Linea",  price: 2_400_000, stock: 0,  status: "inactive",     imageUrl: "/rings-collection.png",    description: "Perfect circle pendant, 18K gold vermeil." },
  { id: "9", name: "Link Chain Bracelet",      sku: "LJB-009", category: "Bracelets", brand: "Arcos",  price: 2_100_000, stock: 11, status: "active",       imageUrl: "/arcus-bracelet.png",      description: "Classic link chain bracelet, elongated oval links." },
  { id: "10",name: "Pantheon Ring",            sku: "LJR-010", category: "Rings",     brand: "Linea",  price: 3_150_000, stock: 4,  status: "active",       imageUrl: "/rings-collection.png",    description: "Architectural ring with column-inspired detailing." },
  { id: "11",name: "Eclipse Stud Earrings",    sku: "LJE-011", category: "Earrings",  brand: "Arcos",  price: 1_350_000, stock: 30, status: "active",       imageUrl: "/earrings-collection.png", description: "Classic eclipse stud earrings." },
  { id: "12",name: "Halo Necklace",            sku: "LJN-012", category: "Necklaces", brand: "Linea",  price: 5_100_000, stock: 6,  status: "active",       imageUrl: "/rings-collection.png",    description: "Full halo necklace with diamond pavé." },
];

const CATEGORIES = ["All", "Earrings", "Necklaces", "Rings", "Bracelets"];
const BRANDS = ["Linea", "Arcos"];
const STATUS_OPTIONS = ["All", "Active", "Inactive", "Out of Stock"];

const STATUS_CONFIG: Record<Product["status"], { label: string; className: string }> = {
  active:       { label: "Active",       className: "bg-green-100 text-green-700 border-green-200" },
  inactive:     { label: "Inactive",     className: "bg-gray-100 text-gray-500 border-gray-200" },
  out_of_stock: { label: "Out of Stock", className: "bg-red-100 text-red-600 border-red-200" },
};

function formatVND(n: number) {
  return "₫ " + n.toLocaleString("vi-VN");
}

// ─── Sort icon helper ─────────────────────────────────────────────────────────

function SortIcon({ col, sortCol, sortDir }: { col: string; sortCol: string; sortDir: "asc" | "desc" }) {
  if (sortCol !== col) return <ChevronsUpDown size={13} className="text-muted-foreground/50 ml-1" />;
  return sortDir === "asc"
    ? <ChevronUp size={13} className="ml-1" style={{ color: "hsl(var(--gold))" }} />
    : <ChevronDown size={13} className="ml-1" style={{ color: "hsl(var(--gold))" }} />;
}

// ─── Product Dialog ───────────────────────────────────────────────────────────

interface ProductDialogProps {
  open: boolean;
  product: Product | null;
  onClose: () => void;
  onSave: (p: Product) => void;
}

function ProductDialog({ open, product, onClose, onSave }: ProductDialogProps) {
  const isEdit = !!product;
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [category, setCategory] = useState(product?.category ?? "");
  const [brand, setBrand] = useState(product?.brand ?? "");
  const [active, setActive] = useState(product?.status === "active");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [salePrice, setSalePrice] = useState(product?.salePrice ? String(product.salePrice) : "");
  const [variants, setVariants] = useState<Variant[]>([]);
  const [metaTitle, setMetaTitle] = useState(product?.name ?? "");
  const [metaDesc, setMetaDesc] = useState(product?.description ?? "");
  const [slug, setSlug] = useState(product ? product.name.toLowerCase().replace(/\s+/g, "-") : "");
  const [saving, setSaving] = useState(false);
  const mainImageRef = useRef<HTMLInputElement>(null);
  const [mainPreview, setMainPreview] = useState<string | null>(product?.imageUrl ?? null);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
  const galleryRef = useRef<HTMLInputElement>(null);

  const handleNameChange = (v: string) => {
    setName(v);
    setSlug(v.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""));
    setMetaTitle(v);
  };

  const addVariant = () =>
    setVariants((p) => [...p, { id: Date.now().toString(), size: "", material: "", additionalPrice: "", stock: "" }]);

  const removeVariant = (id: string) => setVariants((p) => p.filter((v) => v.id !== id));

  const updateVariant = (id: string, field: keyof Omit<Variant, "id">, val: string) =>
    setVariants((p) => p.map((v) => (v.id === id ? { ...v, [field]: val } : v)));

  const handleMainImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setMainPreview(URL.createObjectURL(file));
  };

  const handleGallery = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const previews = files.map((f) => URL.createObjectURL(f));
    setGalleryPreviews((p) => [...p, ...previews].slice(0, 8));
    if (galleryRef.current) galleryRef.current.value = "";
  };

  const removeGallery = (i: number) =>
    setGalleryPreviews((p) => p.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 1000));
    setSaving(false);
    const saved: Product = {
      id: product?.id ?? Date.now().toString(),
      name,
      sku: product?.sku ?? `LJ-${Date.now()}`,
      category,
      brand,
      price: parseFloat(price) || 0,
      salePrice: salePrice ? parseFloat(salePrice) : undefined,
      stock: product?.stock ?? 0,
      status: active ? "active" : "inactive",
      imageUrl: mainPreview ?? "/placeholder.svg",
      description,
    };
    onSave(saved);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[720px] !rounded-none max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg font-light">
            {isEdit ? "Edit Product" : "Add New Product"}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="basic" className="mt-2">
          <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-auto p-0 gap-0">
            {["basic", "variants", "images", "seo"].map((tab) => (
              <TabsTrigger
                key={tab}
                value={tab}
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-[hsl(var(--gold))] data-[state=active]:text-foreground px-4 pb-2 pt-0 text-sm capitalize"
              >
                {tab === "basic" ? "Basic Info" : tab === "variants" ? "Variants & Pricing" : tab === "images" ? "Images" : "SEO"}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Basic Info */}
          <TabsContent value="basic" className="space-y-4 pt-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-light">Product Name</Label>
              <Input value={name} onChange={(e) => handleNameChange(e.target.value)} placeholder="e.g. Pantheon Earrings" className="rounded-none" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-light">Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="rounded-none resize-none" placeholder="Product description..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="rounded-none"><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.filter((c) => c !== "All").map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Brand</Label>
                <Select value={brand} onValueChange={setBrand}>
                  <SelectTrigger className="rounded-none"><SelectValue placeholder="Select brand" /></SelectTrigger>
                  <SelectContent>
                    {BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={active} onCheckedChange={setActive} />
              <Label className="text-sm font-light cursor-pointer" onClick={() => setActive((p) => !p)}>
                {active ? "Active" : "Inactive"}
              </Label>
            </div>
          </TabsContent>

          {/* Variants & Pricing */}
          <TabsContent value="variants" className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Base Price (₫)</Label>
                <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" type="number" className="rounded-none" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Sale Price (₫) <span className="text-muted-foreground">(optional)</span></Label>
                <Input value={salePrice} onChange={(e) => setSalePrice(e.target.value)} placeholder="0" type="number" className="rounded-none" />
              </div>
            </div>

            <Separator />

            <div>
              <div className="flex items-center justify-between mb-3">
                <Label className="text-sm font-light">Variants</Label>
                <Button variant="outline" size="sm" onClick={addVariant} className="rounded-none h-8 text-xs gap-1.5">
                  <Plus size={13} /> Add Variant
                </Button>
              </div>
              {variants.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6 border-2 border-dashed border-border rounded-none">
                  No variants yet — click "Add Variant" to get started
                </p>
              ) : (
                <div className="space-y-2">
                  {variants.map((v) => (
                    <div key={v.id} className="grid grid-cols-4 gap-2 items-center">
                      <Input value={v.size} onChange={(e) => updateVariant(v.id, "size", e.target.value)} placeholder="Size" className="rounded-none h-8 text-xs" />
                      <Input value={v.material} onChange={(e) => updateVariant(v.id, "material", e.target.value)} placeholder="Material" className="rounded-none h-8 text-xs" />
                      <Input value={v.additionalPrice} onChange={(e) => updateVariant(v.id, "additionalPrice", e.target.value)} placeholder="+ Price" type="number" className="rounded-none h-8 text-xs" />
                      <div className="flex gap-1">
                        <Input value={v.stock} onChange={(e) => updateVariant(v.id, "stock", e.target.value)} placeholder="Stock" type="number" className="rounded-none h-8 text-xs" />
                        <button onClick={() => removeVariant(v.id)} className="text-muted-foreground hover:text-destructive transition-colors shrink-0">
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="grid grid-cols-4 gap-2 text-[10px] text-muted-foreground px-0.5">
                    <span>Size</span><span>Material</span><span>Extra Price</span><span>Stock</span>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Images */}
          <TabsContent value="images" className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label className="text-sm font-light">Main Image</Label>
              <div
                onClick={() => mainImageRef.current?.click()}
                className="border-2 border-dashed border-border rounded-none flex flex-col items-center justify-center cursor-pointer hover:border-[hsl(var(--gold))] transition-colors relative overflow-hidden"
                style={{ height: mainPreview ? "auto" : "160px" }}
              >
                {mainPreview ? (
                  <>
                    <img src={mainPreview} alt="Main" className="w-full max-h-48 object-contain" />
                    <div className="absolute inset-0 bg-black/0 hover:bg-black/20 transition-colors flex items-center justify-center">
                      <span className="text-white opacity-0 hover:opacity-100 text-xs font-medium">Change Image</span>
                    </div>
                  </>
                ) : (
                  <>
                    <Upload size={28} className="text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">Click to upload main image</p>
                    <p className="text-xs text-muted-foreground mt-1">PNG, JPG up to 5MB</p>
                  </>
                )}
              </div>
              <input ref={mainImageRef} type="file" accept="image/*" className="hidden" onChange={handleMainImage} />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-light">Gallery Images <span className="text-muted-foreground">(up to 8)</span></Label>
              <div className="flex flex-wrap gap-2">
                {galleryPreviews.map((src, i) => (
                  <div key={i} className="relative w-20 h-20 border border-border rounded-none overflow-hidden">
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    <button onClick={() => removeGallery(i)} className="absolute top-0.5 right-0.5 bg-black/60 rounded-full w-4 h-4 flex items-center justify-center hover:bg-black/80 transition-colors">
                      <X size={10} className="text-white" />
                    </button>
                  </div>
                ))}
                {galleryPreviews.length < 8 && (
                  <button
                    onClick={() => galleryRef.current?.click()}
                    className="w-20 h-20 border-2 border-dashed border-border rounded-none flex flex-col items-center justify-center text-muted-foreground hover:border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))] transition-colors"
                  >
                    <Plus size={18} />
                    <span className="text-[10px] mt-1">Add</span>
                  </button>
                )}
              </div>
              <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" onChange={handleGallery} />
              <p className="text-xs text-muted-foreground">Drag-and-drop or click each box to upload gallery images</p>
            </div>
          </TabsContent>

          {/* SEO */}
          <TabsContent value="seo" className="space-y-4 pt-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-light">Meta Title</Label>
              <Input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder="Page title for search engines" className="rounded-none" />
              <p className="text-xs text-muted-foreground">{metaTitle.length} / 60 characters</p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-light">Meta Description</Label>
              <Textarea value={metaDesc} onChange={(e) => setMetaDesc(e.target.value)} rows={3} className="rounded-none resize-none" placeholder="Brief description for search results..." maxLength={160} />
              <p className="text-xs text-muted-foreground">{metaDesc.length} / 160 characters</p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-light">URL Slug</Label>
              <div className="flex items-center gap-0">
                <span className="h-10 flex items-center px-3 bg-muted border border-r-0 border-input text-xs text-muted-foreground">
                  /product/
                </span>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} className="rounded-none flex-1" />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} className="rounded-none font-light">Cancel</Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="rounded-none px-6 font-light min-w-[120px]"
            style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
          >
            {saving ? <><Loader2 size={14} className="animate-spin mr-2" />Saving…</> : "Save Product"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

type SortField = "name" | "category" | "price" | "stock" | "status";

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>(MOCK_PRODUCTS);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sortCol, setSortCol] = useState<SortField>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  // ── Filter + sort ──
  const filtered = useMemo(() => {
    let list = products;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
    }
    if (filterCategory !== "All") list = list.filter((p) => p.category === filterCategory);
    if (filterStatus !== "All") {
      const map: Record<string, Product["status"]> = { Active: "active", Inactive: "inactive", "Out of Stock": "out_of_stock" };
      list = list.filter((p) => p.status === map[filterStatus]);
    }
    return [...list].sort((a, b) => {
      let av: string | number = a[sortCol] as string | number;
      let bv: string | number = b[sortCol] as string | number;
      if (sortDir === "desc") [av, bv] = [bv, av];
      return typeof av === "number" ? av - (bv as number) : String(av).localeCompare(String(bv));
    });
  }, [products, search, filterCategory, filterStatus, sortCol, sortDir]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const toggleSort = (col: SortField) => {
    if (sortCol === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortCol(col); setSortDir("asc"); }
    setPage(1);
  };

  const toggleRow = (id: string) =>
    setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const toggleAll = () =>
    setSelected(selected.size === paginated.length ? new Set() : new Set(paginated.map((p) => p.id)));

  const handleSave = (p: Product) => {
    setProducts((prev) =>
      prev.find((x) => x.id === p.id) ? prev.map((x) => (x.id === p.id ? p : x)) : [p, ...prev]
    );
    setDialogOpen(false);
    setEditProduct(null);
  };

  const handleDelete = (id: string) => {
    setProducts((p) => p.filter((x) => x.id !== id));
    setSelected((s) => { const n = new Set(s); n.delete(id); return n; });
    setDeleteId(null);
  };

  const handleBulkDelete = () => {
    setProducts((p) => p.filter((x) => !selected.has(x.id)));
    setSelected(new Set());
    setBulkDeleteOpen(false);
  };

  const openAdd = () => { setEditProduct(null); setDialogOpen(true); };
  const openEdit = (p: Product) => { setEditProduct(p); setDialogOpen(true); };
  const openDuplicate = (p: Product) => {
    setEditProduct({ ...p, id: Date.now().toString(), name: p.name + " (Copy)", sku: p.sku + "-C" });
    setDialogOpen(true);
  };

  const SortTh = ({ col, label, className }: { col: SortField; label: string; className?: string }) => (
    <th
      className={cn("pb-3 text-xs font-medium text-muted-foreground cursor-pointer select-none", className)}
      onClick={() => toggleSort(col)}
    >
      <span className="flex items-center gap-0.5">
        {label}<SortIcon col={col} sortCol={sortCol} sortDir={sortDir} />
      </span>
    </th>
  );

  return (
    <div className="space-y-4">
      {/* ── Page Tabs ── */}
      <Tabs defaultValue="all" className="space-y-4">
        <div className="flex items-center gap-3">
          <TabsList className="rounded-none h-9 bg-transparent border-b border-border w-full justify-start gap-0 p-0">
            <TabsTrigger
              value="all"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[hsl(var(--gold))] data-[state=active]:bg-transparent px-4 h-9 text-sm"
            >
              All Products
            </TabsTrigger>
            <TabsTrigger
              value="pending"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[hsl(var(--gold))] data-[state=active]:bg-transparent px-4 h-9 text-sm gap-2"
            >
              Pending Approval
              <span
                className="rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white"
                style={{ background: "hsl(var(--gold))" }}
              >
                5
              </span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="all" className="mt-0">
          {/* ── Toolbar ── */}
          <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <h2 className="font-semibold text-foreground text-base whitespace-nowrap">Products</h2>
          <Badge variant="secondary" className="text-xs font-normal">{filtered.length}</Badge>
        </div>

        <div className="relative w-56">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search products..."
            className="pl-8 h-9 rounded-none text-sm"
          />
        </div>

        <Select value={filterCategory} onValueChange={(v) => { setFilterCategory(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-36 rounded-none text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c === "All" ? "All Categories" : c}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-36 rounded-none text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s === "All" ? "All Status" : s}</SelectItem>)}
          </SelectContent>
        </Select>

        <Button
          onClick={openAdd}
          className="h-9 rounded-none gap-1.5 font-light"
          style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
        >
          <Plus size={15} /> Add Product
        </Button>
      </div>

      {/* ── Bulk action bar ── */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 px-4 py-2.5 bg-[hsl(var(--gold)/0.08)] border border-[hsl(var(--gold)/0.3)] rounded-none">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setBulkDeleteOpen(true)}
            className="h-7 text-xs rounded-none gap-1.5"
          >
            <Trash2 size={13} /> Delete Selected
          </Button>
          <button onClick={() => setSelected(new Set())} className="ml-auto text-muted-foreground hover:text-foreground">
            <X size={16} />
          </button>
        </div>
      )}

      {/* ── Table ── */}
      <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border">
              <tr className="text-left">
                <th className="pb-3 pl-5 pt-4 w-10">
                  <Checkbox
                    checked={paginated.length > 0 && selected.size === paginated.length}
                    onCheckedChange={toggleAll}
                    aria-label="Select all"
                  />
                </th>
                <th className="pb-3 pt-4 pr-3 w-14 text-xs font-medium text-muted-foreground">Image</th>
                <SortTh col="name"     label="Name"     className="pt-4" />
                <SortTh col="category" label="Category" className="pt-4 hidden sm:table-cell" />
                <SortTh col="price"    label="Price"    className="pt-4 text-right" />
                <SortTh col="stock"    label="Stock"    className="pt-4 text-center" />
                <SortTh col="status"   label="Status"   className="pt-4" />
                <th className="pb-3 pt-4 pr-5 text-xs font-medium text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-muted-foreground text-sm">
                    No products found
                  </td>
                </tr>
              ) : paginated.map((product) => {
                const s = STATUS_CONFIG[product.status];
                return (
                  <tr key={product.id} className={cn("hover:bg-muted/20 transition-colors", selected.has(product.id) && "bg-[hsl(var(--gold)/0.05)]")}>
                    <td className="py-3 pl-5">
                      <Checkbox checked={selected.has(product.id)} onCheckedChange={() => toggleRow(product.id)} />
                    </td>
                    <td className="py-3 pr-3">
                      <img src={product.imageUrl} alt={product.name} className="w-10 h-10 rounded-md object-cover bg-muted" />
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-foreground text-sm">{product.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{product.sku}</p>
                    </td>
                    <td className="py-3 pr-4 hidden sm:table-cell">
                      <Badge variant="outline" className="text-xs font-normal">{product.category}</Badge>
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <span className="text-sm font-medium text-foreground">{formatVND(product.price)}</span>
                      {product.salePrice && (
                        <p className="text-xs text-muted-foreground line-through">{formatVND(product.salePrice)}</p>
                      )}
                    </td>
                    <td className="py-3 text-center">
                      <span className={cn("text-sm font-medium", product.stock < 5 && product.stock > 0 ? "text-destructive" : "text-foreground")}>
                        {product.stock}
                      </span>
                    </td>
                    <td className="py-3">
                      <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border", s.className)}>
                        {s.label}
                      </span>
                    </td>
                    <td className="py-3 pr-5 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="p-1.5 text-muted-foreground hover:text-foreground transition-colors rounded hover:bg-muted">
                            <MoreHorizontal size={16} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36">
                          <DropdownMenuItem onClick={() => openEdit(product)} className="gap-2 text-sm cursor-pointer">
                            <Edit size={13} /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openDuplicate(product)} className="gap-2 text-sm cursor-pointer">
                            <Copy size={13} /> Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => setDeleteId(product.id)}
                            className="gap-2 text-sm cursor-pointer text-destructive focus:text-destructive"
                          >
                            <Trash2 size={13} /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-border">
            <p className="text-xs text-muted-foreground">
              Showing {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} of {filtered.length}
            </p>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="h-7 px-2 rounded-none text-xs">Prev</Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Button
                  key={p}
                  variant={p === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPage(p)}
                  className={cn("h-7 w-7 p-0 rounded-none text-xs", p === page && "bg-foreground text-background")}
                >
                  {p}
                </Button>
              ))}
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="h-7 px-2 rounded-none text-xs">Next</Button>
            </div>
          </div>
        )}
      </div>

      {/* ── Add/Edit Dialog ── */}
      {dialogOpen && (
        <ProductDialog
          open={dialogOpen}
          product={editProduct}
          onClose={() => { setDialogOpen(false); setEditProduct(null); }}
          onSave={handleSave}
        />
      )}

      {/* ── Single Delete AlertDialog ── */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">Delete Product?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The product will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && handleDelete(deleteId)}
              className="rounded-none font-light bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Bulk Delete AlertDialog ── */}
      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">Delete {selected.size} Products?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. All selected products will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkDelete} className="rounded-none font-light bg-destructive hover:bg-destructive/90">
              Delete All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
          </div>{/* close space-y-4 inner content */}
        </TabsContent>

        {/* ── Pending Approval Tab ── */}
        <TabsContent value="pending" className="mt-0">
          <ProductApprovalWorkflow />
        </TabsContent>
      </Tabs>
    </div>
  );
}
