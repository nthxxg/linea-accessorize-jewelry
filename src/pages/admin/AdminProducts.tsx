import { useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import { usePermission } from "@/hooks/usePermission";
import { getErrorMessage } from "@/services/apiClient";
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
import VariantManager from "@/components/admin/VariantManager";
import { cn, formatVND } from "@/lib/utils";
import { MATERIAL_OPTIONS, parseMaterials, formatMaterials } from "@/constants/materials";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  useAdminProducts,
  useAdminProduct,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  useBulkUpdateStatus,
} from "@/hooks/useAdminQueries";
import { useCategories } from "@/hooks/useProductQueries";
import type { ProductListItem, Product } from "@/types/api.types";
import type { AdminProductParams, CreateProductPayload, ProductImageInput } from "@/services/adminService";
import { adminService } from "@/services/adminService";
import { productFormSchema } from "@/validations/adminSchemas";
import ExternalLink from "lucide-react/dist/esm/icons/external-link";
import ChevronUpIcon from "lucide-react/dist/esm/icons/chevron-up";
import ChevronDownIcon from "lucide-react/dist/esm/icons/chevron-down";

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_OPTIONS = ["All", "Active", "Inactive", "Draft", "Pending", "Out of Stock"];

const STATUS_MAP: Record<string, string> = {
  Active: "ACTIVE",
  Inactive: "INACTIVE",
  Draft: "DRAFT",
  Pending: "PENDING_APPROVAL",
  "Out of Stock": "ACTIVE",
};

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  ACTIVE:           { label: "Active",       className: "bg-green-100 text-green-700 border-green-200" },
  INACTIVE:         { label: "Inactive",     className: "bg-gray-100 text-gray-500 border-gray-200" },
  DRAFT:            { label: "Draft",        className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  PENDING_APPROVAL: { label: "Pending",      className: "bg-blue-100 text-blue-600 border-blue-200" },
  DELETED:          { label: "Deleted",      className: "bg-red-100 text-red-600 border-red-200" },
};

// ─── Sort icon helper ─────────────────────────────────────────────────────────

type ProductStatus = "DRAFT" | "PENDING_APPROVAL" | "ACTIVE" | "INACTIVE" | "DELETED";
type SortField = "name" | "category" | "price" | "stockQuantity" | "status";

const SORT_FIELD_API: Record<SortField, string> = {
  name: "name",
  category: "category",
  price: "price",
  stockQuantity: "stockQuantity",
  status: "status",
};

function SortIcon({ col, sortCol, sortDir }: { col: string; sortCol: string; sortDir: "asc" | "desc" }) {
  if (sortCol !== col) return <ChevronsUpDown size={13} className="text-muted-foreground/50 ml-1" />;
  return sortDir === "asc"
    ? <ChevronUp size={13} className="ml-1" style={{ color: "hsl(var(--brand))" }} />
    : <ChevronDown size={13} className="ml-1" style={{ color: "hsl(var(--brand))" }} />;
}

// ─── Table Loading Skeleton ──────────────────────────────────────────────────

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-b border-border">
          <td className="py-3 pl-5"><Skeleton className="h-4 w-4" /></td>
          <td className="py-3 pr-3"><Skeleton className="h-10 w-10 rounded-md" /></td>
          <td className="py-3 pr-4">
            <Skeleton className="h-4 w-32 mb-1" />
            <Skeleton className="h-3 w-20" />
          </td>
          <td className="py-3 pr-4 hidden sm:table-cell"><Skeleton className="h-5 w-16" /></td>
          <td className="py-3 text-right"><Skeleton className="h-4 w-24 ml-auto" /></td>
          <td className="py-3 text-center"><Skeleton className="h-4 w-8 mx-auto" /></td>
          <td className="py-3"><Skeleton className="h-5 w-16" /></td>
          <td className="py-3 pr-5 text-right"><Skeleton className="h-6 w-6 ml-auto" /></td>
        </tr>
      ))}
    </>
  );
}

// ─── Product Dialog ───────────────────────────────────────────────────────────

interface ProductDialogProps {
  open: boolean;
  product: Product | null;
  productId: string | null;
  categories: { id: string; name: string; slug: string }[];
  canPublish: boolean;
  onClose: () => void;
  onSave: (payload: CreateProductPayload, imageFiles: File[], id?: string) => Promise<void>;
  saving: boolean;
}

function ProductDialog({ open, product, productId, categories, canPublish, onClose, onSave, saving }: ProductDialogProps) {
  const isEdit = !!productId;
  const isLoading = isEdit && !product;
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [shortDescription, setShortDescription] = useState(product?.shortDescription ?? "");
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [status, setStatus] = useState(product?.status ?? (canPublish ? "ACTIVE" : "DRAFT"));
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [salePrice, setSalePrice] = useState(product?.discountPrice ? String(product.discountPrice) : "");
  const [costPrice, setCostPrice] = useState(product?.costPrice ? String(product.costPrice) : "");
  const [stockQuantity, setStockQuantity] = useState(product ? String(product.stockQuantity) : "0");
  const [minStockLevel, setMinStockLevel] = useState(product ? String(product.minStockLevel) : "0");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [barcode, setBarcode] = useState(product?.barcode ?? "");
  const [materials, setMaterials] = useState<string[]>(parseMaterials(product?.material));
  const [color, setColor] = useState(product?.color ?? "");
  const [weight, setWeight] = useState(product?.weight ? String(product.weight) : "");
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [hasVariants, setHasVariants] = useState(product?.hasVariants ?? false);
  const [metaTitle, setMetaTitle] = useState(product?.metaTitle ?? product?.name ?? "");
  const [metaDesc, setMetaDesc] = useState(product?.metaDescription ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const mainImageRef = useRef<HTMLInputElement>(null);
  const primaryImage = product?.images?.find((img) => img.isPrimary);
  const [mainPreview, setMainPreview] = useState<string | null>(primaryImage?.url ?? null);
  const [mainPublicId, setMainPublicId] = useState<string | null>(primaryImage?.publicId ?? null);
  const [mainFile, setMainFile] = useState<File | null>(null);

  interface GalleryItem { preview: string; publicId: string | null; file: File | null; altText: string }
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>(
    () => (product?.images?.filter(img => !img.isPrimary) ?? []).map(img => ({
      preview: img.url,
      publicId: img.publicId ?? null,
      file: null,
      altText: img.altText ?? "",
    }))
  );
  useEffect(() => {
    if (!product) return;
    setName(product.name ?? "");
    setDescription(product.description ?? "");
    setShortDescription(product.shortDescription ?? "");
    setCategoryId(product.categoryId ?? "");
    setStatus(product.status ?? (canPublish ? "ACTIVE" : "DRAFT"));
    setPrice(String(product.price));
    setSalePrice(product.discountPrice ? String(product.discountPrice) : "");
    setCostPrice(product.costPrice ? String(product.costPrice) : "");
    setStockQuantity(String(product.stockQuantity));
    setMinStockLevel(String(product.minStockLevel));
    setSku(product.sku ?? "");
    setBarcode(product.barcode ?? "");
    setMaterials(parseMaterials(product.material));
    setColor(product.color ?? "");
    setWeight(product.weight ? String(product.weight) : "");
    setIsFeatured(product.isFeatured ?? false);
    setMetaTitle(product.metaTitle ?? product.name ?? "");
    setMetaDesc(product.metaDescription ?? "");
    setSlug(product.slug ?? "");
    const primary = product.images?.find((img) => img.isPrimary);
    setMainPreview(primary?.url ?? null);
    setMainPublicId(primary?.publicId ?? null);
    setMainFile(null);
    setGalleryItems(
      (product.images?.filter(img => !img.isPrimary) ?? []).map(img => ({
        preview: img.url,
        publicId: img.publicId ?? null,
        file: null,
        altText: img.altText ?? "",
      }))
    );
  }, [product, canPublish]);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const handleNameChange = (v: string) => {
    setName(v);
    setSlug(v.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-{2,}/g, "-").replace(/^-|-$/g, ""));
    setMetaTitle(v.slice(0, 70));
  };

  const handleMainImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setMainFile(file);
      setMainPreview(URL.createObjectURL(file));
      setMainPublicId(null);
    }
  };

  const handleGallery = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const newItems: GalleryItem[] = files.map((f) => ({
      preview: URL.createObjectURL(f),
      publicId: null,
      file: f,
      altText: "",
    }));
    setGalleryItems((prev) => [...prev, ...newItems].slice(0, 8));
    if (galleryRef.current) galleryRef.current.value = "";
  };

  const removeGallery = (i: number) => {
    setGalleryItems((prev) => prev.filter((_, idx) => idx !== i));
  };

  const moveGallery = (from: number, dir: -1 | 1) => {
    setGalleryItems((prev) => {
      const to = from + dir;
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  };

  const updateGalleryAlt = (i: number, altText: string) => {
    setGalleryItems((prev) => prev.map((item, idx) => idx === i ? { ...item, altText } : item));
  };

  const buildAndSave = async (overrideStatus?: string) => {
    const validation = productFormSchema.safeParse({
      name,
      categoryId,
      price: parseFloat(price) || 0,
      slug,
      discountPrice: salePrice ? parseFloat(salePrice) : undefined,
      costPrice: costPrice ? parseFloat(costPrice) : undefined,
      stockQuantity: hasVariants && !isEdit ? 0 : parseInt(stockQuantity) || 0,
      minStockLevel: parseInt(minStockLevel) || 0,
      metaTitle: metaTitle || undefined,
      metaDescription: metaDesc || undefined,
    });
    if (!validation.success) {
      const firstError = validation.error.errors[0];
      toast.error(firstError.message);
      return;
    }

    setUploadError(null);
    setUploading(true);
    try {
      // Separate existing images (URLs) from new files
      const existingImages: ProductImageInput[] = [];
      const newFiles: File[] = [];

      if (mainFile) {
        newFiles.push(mainFile);
      } else if (mainPreview?.startsWith('http')) {
        existingImages.push({
          url: mainPreview, publicId: mainPublicId ?? undefined, isPrimary: true, displayOrder: 0,
        });
      }

      galleryItems.forEach((item, i) => {
        if (item.file) {
          newFiles.push(item.file);
        } else if (item.preview.startsWith('http')) {
          existingImages.push({
            url: item.preview, publicId: item.publicId ?? undefined, altText: item.altText || undefined, isPrimary: false, displayOrder: existingImages.length + i,
          });
        }
      });

      const payload: CreateProductPayload = {
        name,
        slug,
        description: description || undefined,
        shortDescription: shortDescription || undefined,
        price: parseFloat(price),
        discountPrice: salePrice ? parseFloat(salePrice) : undefined,
        costPrice: costPrice ? parseFloat(costPrice) : undefined,
        stockQuantity: hasVariants && !isEdit ? 0 : parseInt(stockQuantity) || 0,
        minStockLevel: parseInt(minStockLevel) || 0,
        sku: sku || undefined,
        barcode: barcode || undefined,
        material: materials.length > 0 ? formatMaterials(materials) : undefined,
        color: color || undefined,
        weight: weight ? parseFloat(weight) : undefined,
        status: overrideStatus ?? status,
        isFeatured,
        hasVariants,
        metaTitle: metaTitle || undefined,
        metaDescription: metaDesc || undefined,
        categoryId,
        images: existingImages.length > 0 ? existingImages : undefined,
      };

      await onSave(payload, newFiles, productId ?? undefined);
    } catch {
      toast.error('Failed to save product. Please try again.');
      setUploadError('Failed to save product. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = () => buildAndSave();
  const handleSubmitForApproval = () => buildAndSave("PENDING_APPROVAL");

  const statusLabel = STATUS_CONFIG[status]?.label ?? status;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[720px] !rounded-none max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="font-serif text-lg font-light">
              {isEdit ? "Edit Product" : "Add New Product"}
            </DialogTitle>
            {isEdit && slug && (
              <a
                href={`/product/${slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mr-6"
              >
                <ExternalLink size={12} />
                View on Storefront
              </a>
            )}
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={24} className="animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Loading product data...</span>
          </div>
        ) : (
        <Tabs defaultValue="basic" className="mt-2">
          <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-auto p-0 gap-0">
            {["basic", "variants", "images", "seo"].map((tab) => (
              <TabsTrigger
                key={tab}
                value={tab}
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-[hsl(var(--brand))] data-[state=active]:text-foreground px-4 pb-2 pt-0 text-sm capitalize"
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
              <Label className="text-sm font-light">Short Description <span className="text-muted-foreground">(optional)</span></Label>
              <Textarea value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} rows={2} className="rounded-none resize-none" placeholder="Brief product summary..." />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-light">Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="rounded-none resize-none" placeholder="Product description..." />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-light">Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="rounded-none"><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-light">Material <span className="text-muted-foreground">(optional)</span></Label>
              <ToggleGroup
                type="multiple"
                value={materials}
                onValueChange={setMaterials}
                className="justify-start gap-2"
              >
                {MATERIAL_OPTIONS.map((opt) => (
                  <ToggleGroupItem
                    key={opt.value}
                    value={opt.value}
                    className="rounded-none border border-border px-4 py-2 text-sm font-light data-[state=on]:border-foreground data-[state=on]:bg-foreground data-[state=on]:text-background"
                  >
                    {opt.value}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-light">Color <span className="text-muted-foreground">(optional)</span></Label>
              <Input value={color} onChange={(e) => setColor(e.target.value)} placeholder="e.g. Gold" className="rounded-none" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-sm font-light">SKU</Label>
                <Input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="e.g. LJE-001" className="rounded-none" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Barcode <span className="text-muted-foreground">(optional)</span></Label>
                <Input value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder="e.g. 8901234567890" className="rounded-none" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Stock Quantity</Label>
                <Input
                  value={hasVariants ? (isEdit ? stockQuantity : "0") : stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  placeholder="0"
                  type="number"
                  className={cn("rounded-none", hasVariants && "bg-muted text-muted-foreground cursor-not-allowed")}
                  disabled={hasVariants}
                />
                {hasVariants && (
                  <p className="text-xs text-muted-foreground">Stock is managed per variant in the Variants tab.</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Min Stock Level</Label>
                <Input value={minStockLevel} onChange={(e) => setMinStockLevel(e.target.value)} placeholder="0" type="number" className="rounded-none" />
              </div>
            </div>
            <div className="flex items-center gap-6">
              {/* Status controls */}
              {canPublish ? (
                <div className="space-y-1.5">
                  <Label className="text-sm font-light">Status</Label>
                  <Select value={status} onValueChange={(val) => setStatus(val as ProductStatus)}>
                    <SelectTrigger className="rounded-none w-44"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DRAFT">Draft</SelectItem>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="INACTIVE">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border", STATUS_CONFIG[status]?.className ?? "")}>
                    {statusLabel}
                  </span>
                  {status === "DRAFT" && isEdit && (
                    <p className="text-xs text-muted-foreground">Use "Save & Submit" to request approval</p>
                  )}
                </div>
              )}
              <div className="flex items-center gap-3">
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
                <Label className="text-sm font-light cursor-pointer" onClick={() => setIsFeatured((p) => !p)}>
                  Featured
                </Label>
              </div>
            </div>
          </TabsContent>

          {/* Variants & Pricing */}
          <TabsContent value="variants" className="space-y-4 pt-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Base Price (₫)</Label>
                <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" type="number" className="rounded-none" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Sale Price (₫) <span className="text-muted-foreground">(opt.)</span></Label>
                <Input value={salePrice} onChange={(e) => setSalePrice(e.target.value)} placeholder="0" type="number" className="rounded-none" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-light">Cost Price (₫) <span className="text-muted-foreground">(opt.)</span></Label>
                <Input value={costPrice} onChange={(e) => setCostPrice(e.target.value)} placeholder="0" type="number" className="rounded-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-light">Weight (g) <span className="text-muted-foreground">(optional)</span></Label>
              <Input value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="0" type="number" className="rounded-none max-w-[200px]" />
            </div>

            <Separator />

            {/* Variant toggle */}
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-light">This product has variants</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Enable to manage size/material combinations with individual pricing and stock.</p>
              </div>
              <Switch checked={hasVariants} onCheckedChange={setHasVariants} />
            </div>

            {hasVariants && (
              <VariantManager
                productId={productId ?? undefined}
                categorySlug={categories.find((c) => c.id === categoryId)?.slug}
                basePrice={parseFloat(price) || 0}
                baseSku={sku || slug}
              />
            )}
          </TabsContent>

          {/* Images */}
          <TabsContent value="images" className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label className="text-sm font-light">Main Image</Label>
              <div
                onClick={() => mainImageRef.current?.click()}
                className="border-2 border-dashed border-border rounded-none flex flex-col items-center justify-center cursor-pointer hover:border-[hsl(var(--brand))] transition-colors relative overflow-hidden"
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
                    <p className="text-xs text-muted-foreground mt-1">PNG, JPG, WebP up to 10MB</p>
                  </>
                )}
              </div>
              <input ref={mainImageRef} type="file" accept="image/*" className="hidden" onChange={handleMainImage} />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-light">Gallery Images <span className="text-muted-foreground">(up to 8)</span></Label>
              <div className="flex flex-wrap gap-3">
                {galleryItems.map((item, i) => (
                  <div key={i} className="flex flex-col gap-1 w-20">
                    <div className="relative w-20 h-20 border border-border rounded-none overflow-hidden">
                      <img src={item.preview} alt={item.altText} className="w-full h-full object-cover" />
                      <button onClick={() => removeGallery(i)} className="absolute top-0.5 right-0.5 bg-black/60 rounded-full w-4 h-4 flex items-center justify-center hover:bg-black/80 transition-colors">
                        <X size={10} className="text-white" />
                      </button>
                    </div>
                    <div className="flex gap-0.5 justify-center">
                      <button
                        onClick={() => moveGallery(i, -1)}
                        disabled={i === 0}
                        className="w-5 h-5 flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                        aria-label="Move up"
                      >
                        <ChevronUpIcon size={12} />
                      </button>
                      <button
                        onClick={() => moveGallery(i, 1)}
                        disabled={i === galleryItems.length - 1}
                        className="w-5 h-5 flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                        aria-label="Move down"
                      >
                        <ChevronDownIcon size={12} />
                      </button>
                    </div>
                    <Input
                      value={item.altText}
                      onChange={(e) => updateGalleryAlt(i, e.target.value)}
                      placeholder="Alt text"
                      className="rounded-none text-[10px] h-6 px-1"
                    />
                  </div>
                ))}
                {galleryItems.length < 8 && (
                  <button
                    onClick={() => galleryRef.current?.click()}
                    className="w-20 h-20 border-2 border-dashed border-border rounded-none flex flex-col items-center justify-center text-muted-foreground hover:border-[hsl(var(--brand))] hover:text-[hsl(var(--brand))] transition-colors"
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
              <Input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} maxLength={70} placeholder="Page title for search engines" className="rounded-none" />
              <p className="text-xs text-muted-foreground">{metaTitle.length} / 70 characters</p>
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
        )}

        <DialogFooter className="gap-2 pt-2">
          {uploadError && (
            <p className="text-xs text-destructive text-right pr-1 self-center">{uploadError}</p>
          )}
          <Button variant="ghost" onClick={onClose} className="rounded-none font-light">Cancel</Button>
          {!canPublish && (status === "DRAFT" || !isEdit) ? (
            <>
              <Button
                variant="outline"
                onClick={handleSave}
                disabled={uploading || saving}
                className="rounded-none px-4 font-light"
              >
                {(uploading || saving)
                  ? <><Loader2 size={14} className="animate-spin mr-2" />Saving…</>
                  : 'Save as Draft'}
              </Button>
              <Button
                onClick={handleSubmitForApproval}
                disabled={uploading || saving}
                className="rounded-none px-4 font-light min-w-[160px]"
                style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
              >
                {(uploading || saving)
                  ? <><Loader2 size={14} className="animate-spin mr-2" />{uploading ? 'Uploading…' : 'Submitting…'}</>
                  : 'Save & Submit for Approval'}
              </Button>
            </>
          ) : (
            <Button
              onClick={handleSave}
              disabled={uploading || saving}
              className="rounded-none px-6 font-light min-w-[120px]"
              style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
            >
              {(uploading || saving)
                ? <><Loader2 size={14} className="animate-spin mr-2" />{uploading ? 'Uploading…' : 'Saving…'}</>
                : 'Save Product'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminProducts() {
  const { can } = usePermission();
  const canDelete = can("product:delete");
  const canPublish = can("product:publish");
  const [search, setSearch] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sortCol, setSortCol] = useState<SortField>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editProductId, setEditProductId] = useState<string | null>(null);
  const [duplicateProduct, setDuplicateProduct] = useState<Product | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const params: AdminProductParams = {
    page,
    limit: PER_PAGE,
    search: search.trim() || undefined,
    categoryId: filterCategoryId !== "All" ? filterCategoryId : undefined,
    status: filterStatus !== "All" ? STATUS_MAP[filterStatus] : undefined,
    sort: SORT_FIELD_API[sortCol],
    order: sortDir,
  };

  const { data: productsData, isLoading } = useAdminProducts(params);
  const { data: fullProduct } = useAdminProduct(editProductId ?? undefined);
  const { data: categoriesData } = useCategories();
  const { data: pendingData } = useAdminProducts({ status: 'PENDING_APPROVAL', limit: 1 });
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const bulkUpdateStatus = useBulkUpdateStatus();

  const products = productsData?.data ?? [];
  const pagination = productsData?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const totalCount = pagination?.total ?? 0;

  const categories = categoriesData ?? [];
  const pendingCount = pendingData?.pagination?.total ?? 0;

  const toggleSort = (col: SortField) => {
    if (sortCol === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortCol(col); setSortDir("asc"); }
    setPage(1);
  };

  const toggleRow = (id: string) =>
    setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const toggleAll = () =>
    setSelected(selected.size === products.length ? new Set() : new Set(products.map((p) => p.id)));

  const handleSave = async (payload: CreateProductPayload, imageFiles: File[], id?: string) => {
    try {
      if (id) {
        await updateProduct.mutateAsync({ id, payload, imageFiles });
        toast.success("Product updated");
      } else {
        await createProduct.mutateAsync({ payload, imageFiles });
        toast.success("Product created");
      }
      setDialogOpen(false);
      setEditProductId(null);
      setDuplicateProduct(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProduct.mutateAsync(id);
      setSelected((s) => { const n = new Set(s); n.delete(id); return n; });
      setDeleteId(null);
      toast.success("Product deleted");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleBulkDelete = async () => {
    try {
      const ids = Array.from(selected);
      await Promise.all(ids.map((id) => deleteProduct.mutateAsync(id)));
      setSelected(new Set());
      setBulkDeleteOpen(false);
      toast.success(`${ids.length} product(s) deleted`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const openAdd = () => { setEditProductId(null); setDuplicateProduct(null); setDialogOpen(true); };
  const openEdit = (p: ProductListItem) => { setEditProductId(p.id); setDuplicateProduct(null); setDialogOpen(true); };
  const openDuplicate = async (p: ProductListItem) => {
    try {
      const full = await adminService.getAdminProduct(p.id);
      setDuplicateProduct({ ...full, id: "", name: full.name + " (Copy)", slug: full.slug + "-copy" });
      setEditProductId(null);
      setDialogOpen(true);
    } catch {
      setDuplicateProduct(null);
    }
  };

  const isMutating = createProduct.isPending || updateProduct.isPending;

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
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[hsl(var(--brand))] data-[state=active]:bg-transparent px-4 h-9 text-sm"
            >
              All Products
            </TabsTrigger>
            <TabsTrigger
              value="pending"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[hsl(var(--brand))] data-[state=active]:bg-transparent px-4 h-9 text-sm gap-2"
            >
              Pending Approval
              {pendingCount > 0 && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white"
                  style={{ background: "hsl(var(--brand))" }}
                >
                  {pendingCount}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="all" className="mt-0">
          {/* ── Toolbar ── */}
          <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <h2 className="font-semibold text-foreground text-base whitespace-nowrap">Products</h2>
          <Badge variant="secondary" className="text-xs font-normal">{totalCount}</Badge>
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

        <Select value={filterCategoryId} onValueChange={(v) => { setFilterCategoryId(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-36 rounded-none text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Categories</SelectItem>
            {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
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
          style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
        >
          <Plus size={15} /> Add Product
        </Button>
      </div>

      {/* ── Bulk action bar ── */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 px-4 py-2.5 bg-[hsl(var(--brand)/0.08)] border border-[hsl(var(--brand)/0.3)] rounded-none">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-7 text-xs rounded-none gap-1.5">
                Change Status
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-40">
              {(["ACTIVE", "INACTIVE", "DRAFT"] as const).map((s) => (
                <DropdownMenuItem
                  key={s}
                  className="text-sm cursor-pointer"
                  onClick={async () => {
                    try {
                      const ids = Array.from(selected);
                      await bulkUpdateStatus.mutateAsync({ productIds: ids, status: s });
                      setSelected(new Set());
                      toast.success(`${ids.length} product(s) updated to ${STATUS_CONFIG[s]?.label ?? s}`);
                    } catch (error) {
                      toast.error(getErrorMessage(error));
                    }
                  }}
                >
                  <span className={cn("inline-block w-2 h-2 rounded-full mr-2", STATUS_CONFIG[s]?.className?.split(' ')[0])} />
                  {STATUS_CONFIG[s]?.label ?? s}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {canDelete && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setBulkDeleteOpen(true)}
              className="h-7 text-xs rounded-none gap-1.5"
            >
              <Trash2 size={13} /> Delete Selected
            </Button>
          )}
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
                    checked={products.length > 0 && selected.size === products.length}
                    onCheckedChange={toggleAll}
                    aria-label="Select all"
                  />
                </th>
                <th className="pb-3 pt-4 pr-3 w-14 text-xs font-medium text-muted-foreground">Image</th>
                <SortTh col="name"          label="Name"     className="pt-4" />
                <SortTh col="category"      label="Category" className="pt-4 hidden sm:table-cell" />
                <SortTh col="price"         label="Price"    className="pt-4 text-right" />
                <SortTh col="stockQuantity" label="Stock"    className="pt-4 text-center" />
                <SortTh col="status"        label="Status"   className="pt-4" />
                <th className="pb-3 pt-4 pr-5 text-xs font-medium text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <TableSkeleton />
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-muted-foreground text-sm">
                    No products found
                  </td>
                </tr>
              ) : products.map((product) => {
                const s = STATUS_CONFIG[product.status] ?? STATUS_CONFIG.ACTIVE;
                const primaryImg = product.images?.find((img) => img.isPrimary);
                const imgUrl = primaryImg?.url ?? product.images?.[0]?.url ?? "/placeholder.svg";
                return (
                  <tr key={product.id} className={cn("hover:bg-muted/20 transition-colors", selected.has(product.id) && "bg-[hsl(var(--brand)/0.05)]")}>
                    <td className="py-3 pl-5">
                      <Checkbox checked={selected.has(product.id)} onCheckedChange={() => toggleRow(product.id)} />
                    </td>
                    <td className="py-3 pr-3">
                      <img src={imgUrl} alt={product.name} className="w-10 h-10 rounded-md object-cover bg-muted" />
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-foreground text-sm">{product.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{product.slug}</p>
                    </td>
                    <td className="py-3 pr-4 hidden sm:table-cell">
                      <Badge variant="outline" className="text-xs font-normal">{product.category?.name}</Badge>
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <span className="text-sm font-medium text-foreground">{formatVND(product.price)}</span>
                      {product.discountPrice != null && (
                        <p className="text-xs text-muted-foreground line-through">{formatVND(product.discountPrice)}</p>
                      )}
                    </td>
                    <td className="py-3 text-center">
                      <span className={cn("text-sm font-medium", product.stockQuantity < 5 && product.stockQuantity > 0 ? "text-destructive" : "text-foreground")}>
                        {product.stockQuantity}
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
                          <DropdownMenuItem asChild className="gap-2 text-sm cursor-pointer">
                            <a href={`/product/${product.slug}`} target="_blank" rel="noopener noreferrer">
                              <ExternalLink size={13} /> View
                            </a>
                          </DropdownMenuItem>
                          {canDelete && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeleteId(product.id)}
                                className="gap-2 text-sm cursor-pointer text-destructive focus:text-destructive"
                              >
                                <Trash2 size={13} /> Delete
                              </DropdownMenuItem>
                            </>
                          )}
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
              Showing {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, totalCount)} of {totalCount}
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
          product={duplicateProduct ?? fullProduct ?? null}
          productId={editProductId}
          categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
          canPublish={canPublish}
          onClose={() => { setDialogOpen(false); setEditProductId(null); setDuplicateProduct(null); }}
          onSave={handleSave}
          saving={isMutating}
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
