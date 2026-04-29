import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { usePermission } from "@/hooks/usePermission";
import { getErrorMessage } from "@/services/apiClient";
import Plus from "lucide-react/dist/esm/icons/plus";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import X from "lucide-react/dist/esm/icons/x";
import Upload from "lucide-react/dist/esm/icons/upload";
import Pencil from "lucide-react/dist/esm/icons/pencil";
import ExternalLink from "lucide-react/dist/esm/icons/external-link";
import ChevronUpIcon from "lucide-react/dist/esm/icons/chevron-up";
import ChevronDownIcon from "lucide-react/dist/esm/icons/chevron-down";
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left";
import VariantManager from "@/components/admin/VariantManager";
import { MaterialDialog, type MaterialFormData } from "@/components/admin/MaterialDialog";
import { cn } from "@/lib/utils";
import { slugify } from "@/lib/slugify";
import { MATERIAL_OPTIONS, getMaterialLabel, getMaterialColor } from "@/constants/materials";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  useAdminProduct,
  useCreateProduct,
  useUpdateProduct,
  useMaterials,
  useCreateMaterial,
  useUpdateMaterial,
  useDeleteMaterial,
} from "@/hooks/useAdminQueries";
import { useCategories } from "@/hooks/useProductQueries";
import type { Product } from "@/types/api.types";
import type { Material } from "@/types/api.types";
import type { CreateProductPayload, ProductImageInput, MaterialInput } from "@/services/adminService";
import { adminService } from "@/services/adminService";
import { productFormSchema } from "@/validations/adminSchemas";

// ─── Types ───────────────────────────────────────────────────────────────────

type ProductStatus = "DRAFT" | "PENDING_APPROVAL" | "ACTIVE" | "INACTIVE" | "DELETED";

interface GalleryItem {
  preview: string;
  publicId: string | null;
  file: File | null;
  altText: string;
  materialId: string | null;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function AdminProductForm() {
  const { t } = useTranslation("admin");
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { can } = usePermission();
  const canPublish = can("product:publish");
  const canDeleteMaterial = can("material:delete");

  const isEdit = !!id;
  const duplicateId = searchParams.get("duplicate");

  // ── Data fetching ──
  const { data: fetchedProduct, isLoading: productLoading } = useAdminProduct(id ?? duplicateId ?? undefined);
  const { data: categoriesData } = useCategories();
  const categories = categoriesData ?? [];

  // ── Product mutations ──
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const isMutating = createProduct.isPending || updateProduct.isPending;

  // Build product source (handle duplicate: strip id/slug)
  const product: Product | null = duplicateId && fetchedProduct
    ? { ...fetchedProduct, id: "", name: fetchedProduct.name + " " + t("products.copyNameSuffix"), slug: fetchedProduct.slug + "-copy" }
    : isEdit
      ? (fetchedProduct ?? null)
      : null;

  // ── Form state ──
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<ProductStatus>(canPublish ? "ACTIVE" : "DRAFT");
  const [price, setPrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("0");
  const [minStockLevel, setMinStockLevel] = useState("0");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [materials, setMaterials] = useState<string[]>([]);
  const [weight, setWeight] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [hasVariants, setHasVariants] = useState(false);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDesc, setMetaDesc] = useState("");
  const [slug, setSlug] = useState("");

  // ── Materials (scoped by product) ──
  // For existing products: load from API. For new products: use local state.
  const { data: apiMaterials = [] } = useMaterials(isEdit ? id : undefined, true);
  const [localMaterials, setLocalMaterials] = useState<Material[]>([]);
  // Derive materials from variant attributes when no Material DB records exist
  const variantDerivedMaterials: Material[] = (() => {
    if (!isEdit || apiMaterials.length > 0) return [];
    const variants = product?.variants ?? [];
    if (!product?.hasVariants || variants.length === 0) return [];
    const matSet = new Set<string>();
    for (const v of variants) {
      for (const attr of v.attributes) {
        if (attr.name === "Material") matSet.add(attr.value);
      }
    }
    return Array.from(matSet).map((value, i) => ({
      id: value,
      productId: id || "",
      value,
      label: getMaterialLabel(value),
      colorHex: getMaterialColor(value) ?? null,
      displayOrder: i,
      isActive: true,
      createdAt: "",
      updatedAt: "",
    }));
  })();

  // Đã chọn: real Material records from DB (or derived from variant attributes
  // when variant-generation auto-inserted them). In create mode this is the
  // locally-built list. No hardcoded fallback — an empty product shows an
  // empty "Đã chọn" row, and the user picks from "Gợi ý" below.
  const selectedMaterials: Material[] = isEdit
    ? (apiMaterials.length > 0 ? apiMaterials : variantDerivedMaterials)
    : localMaterials;

  // Gợi ý: hardcoded presets, filtered to exclude anything already saved.
  const suggestedMaterials = MATERIAL_OPTIONS.filter(
    (opt) => !selectedMaterials.some((m) => m.value === opt.value),
  );

  // Materials that can be assigned to images. Only real DB rows have valid IDs the
  // backend can resolve via FK — variant-derived rows (id === value) don't exist
  // in the Material table, and local-only create-mode rows don't have IDs yet.
  const pickableMaterials: Material[] = isEdit ? apiMaterials : [];
  const createMaterialMut = useCreateMaterial();
  const updateMaterialMut = useUpdateMaterial();
  const deleteMaterialMut = useDeleteMaterial();
  const [matDialogOpen, setMatDialogOpen] = useState(false);
  const [editMaterial, setEditMaterial] = useState<Material | null>(null);
  const [deleteMaterialTarget, setDeleteMaterialTarget] = useState<Material | null>(null);

  // ── Image state ──
  const mainImageRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [mainPreview, setMainPreview] = useState<string | null>(null);
  const [mainPublicId, setMainPublicId] = useState<string | null>(null);
  const [mainFile, setMainFile] = useState<File | null>(null);
  const [mainMaterialId, setMainMaterialId] = useState<string | null>(null);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // ── Populate form when product loads ──
  useEffect(() => {
    if (!product) return;
    setName(product.name ?? "");
    setDescription(product.description ?? "");
    setShortDescription(product.shortDescription ?? "");
    setCategoryId(product.categoryId ?? "");
    setStatus((product.status as ProductStatus) ?? (canPublish ? "ACTIVE" : "DRAFT"));
    setPrice(String(product.price));
    setSalePrice(product.discountPrice ? String(product.discountPrice) : "");
    setCostPrice(product.costPrice ? String(product.costPrice) : "");
    setStockQuantity(String(product.stockQuantity));
    setMinStockLevel(String(product.minStockLevel));
    setSku(product.sku ?? "");
    setBarcode(product.barcode ?? "");
    // Derive materials: from Material DB records first, then from variant attributes
    const matValues = (product.materials ?? []).map((m) => m.value);
    if (matValues.length === 0 && product.hasVariants && (product.variants?.length ?? 0) > 0) {
      const matSet = new Set<string>();
      for (const v of product.variants!) {
        for (const attr of v.attributes) {
          if (attr.name === "Material") matSet.add(attr.value);
        }
      }
      setMaterials(Array.from(matSet));
    } else {
      setMaterials(matValues);
    }
    setWeight(product.weight ? String(product.weight) : "");
    setIsFeatured(product.isFeatured ?? false);
    setHasVariants(product.hasVariants ?? false);
    setMetaTitle(product.metaTitle ?? product.name ?? "");
    setMetaDesc(product.metaDescription ?? "");
    setSlug(product.slug ?? "");
    const primary = product.images?.find((img) => img.isPrimary);
    setMainPreview(primary?.url ?? null);
    setMainPublicId(primary?.publicId ?? null);
    setMainFile(null);
    setMainMaterialId(primary?.materialId ?? null);
    setGalleryItems(
      (product.images?.filter((img) => !img.isPrimary) ?? []).map((img) => ({
        preview: img.url,
        publicId: img.publicId ?? null,
        file: null,
        altText: img.altText ?? "",
        materialId: img.materialId ?? null,
      })),
    );
  }, [product?.id, canPublish]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers ──

  const handleNameChange = (v: string) => {
    setName(v);
    setSlug(slugify(v));
    setMetaTitle(v.slice(0, 70));
  };

  const handleMainImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setMainFile(file);
      setMainPreview(URL.createObjectURL(file));
      setMainPublicId(null);
      setMainMaterialId(null); // new upload starts unassigned; admin can assign after first save
    }
  };

  const handleGallery = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const newItems: GalleryItem[] = files.map((f) => ({
      preview: URL.createObjectURL(f),
      publicId: null,
      file: f,
      altText: "",
      materialId: null,
    }));
    setGalleryItems((prev) => [...prev, ...newItems].slice(0, 8));
    if (galleryRef.current) galleryRef.current.value = "";
  };

  const updateGalleryMaterialId = (i: number, materialId: string | null) => {
    setGalleryItems((prev) =>
      prev.map((item, idx) => (idx === i ? { ...item, materialId } : item)),
    );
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
    setGalleryItems((prev) => prev.map((item, idx) => (idx === i ? { ...item, altText } : item)));
  };

  // ── Material CRUD handlers ──

  const handleSaveMaterial = async (data: MaterialFormData & { id?: string }) => {
    try {
      if (isEdit && id) {
        // Existing product: save to DB via API
        if (data.id) {
          await updateMaterialMut.mutateAsync({
            id: data.id,
            payload: { value: data.value, label: data.label, colorHex: data.colorHex || null, displayOrder: data.displayOrder },
          });
          toast.success(t("products.materialToast.updated"));
        } else {
          await createMaterialMut.mutateAsync({ productId: id, value: data.value!, label: data.label!, colorHex: data.colorHex || null, displayOrder: data.displayOrder });
          toast.success(t("products.materialToast.created"), {
            description: `${data.label}`,
          });
        }
      } else {
        // New product: save to local state only (will be sent with product creation)
        const localMat: Material = {
          id: data.id || `local-${Date.now()}`,
          productId: "",
          value: data.value,
          label: data.label,
          colorHex: data.colorHex || null,
          displayOrder: data.displayOrder ?? 0,
          isActive: true,
          createdAt: "",
          updatedAt: "",
        };
        if (data.id) {
          setLocalMaterials((prev) => prev.map((m) => m.id === data.id ? localMat : m));
        } else {
          setLocalMaterials((prev) => [...prev, localMat]);
        }
        // Auto-select newly added material
        if (!data.id) {
          setMaterials((prev) => [...prev, data.value]);
        }
        toast.success(data.id ? t("products.materialToast.updated") : t("products.materialToast.created"), {
          description: `${data.label}`,
        });
      }
      setMatDialogOpen(false);
      setEditMaterial(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleDeleteMaterial = async () => {
    if (!deleteMaterialTarget) return;
    try {
      if (isEdit && id) {
        // Existing product: delete from DB
        await deleteMaterialMut.mutateAsync(deleteMaterialTarget.id);
      } else {
        // New product: remove from local state
        setLocalMaterials((prev) => prev.filter((m) => m.id !== deleteMaterialTarget.id));
      }
      setMaterials((prev) => prev.filter((v) => v !== deleteMaterialTarget.value));
      toast.success(t("products.materialToast.deleted"));
      setDeleteMaterialTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  // Add a suggested material preset. In edit mode we POST immediately so the
  // chip moves from "Gợi ý" to "Đã chọn" as soon as the cache invalidates.
  // In create mode we push into the local state; the real record is created
  // later as part of the product-create payload (buildAndSave).
  const addSuggestion = async (value: string) => {
    const preset = MATERIAL_OPTIONS.find((m) => m.value === value);
    if (!preset) return;

    if (isEdit && id) {
      try {
        await createMaterialMut.mutateAsync({
          productId: id,
          value,
          label: preset.label,
          colorHex: preset.color,
          displayOrder: apiMaterials.length,
        });
      } catch (error) {
        const msg = getErrorMessage(error);
        // Race / stale cache: treat "đã tồn tại" as a no-op instead of hard error.
        if (msg.includes("đã tồn tại")) {
          toast.info(t("products.materialToast.alreadyAdded"));
        } else {
          toast.error(msg);
        }
      }
      return;
    }

    // Create mode: build a local Material object and select it.
    setLocalMaterials((prev) =>
      prev.some((m) => m.value === value)
        ? prev
        : [
            ...prev,
            {
              id: value,
              productId: "",
              value,
              label: preset.label,
              colorHex: preset.color,
              displayOrder: prev.length,
              isActive: true,
              createdAt: "",
              updatedAt: "",
            },
          ],
    );
    setMaterials((prev) => (prev.includes(value) ? prev : [...prev, value]));
  };

  // ── Build & Save ──

  const buildAndSave = async (overrideStatus?: string) => {
    const validation = productFormSchema.safeParse({
      name,
      description: description || undefined,
      shortDescription: shortDescription || undefined,
      categoryId,
      price: parseFloat(price) || 0,
      slug,
      sku: sku || undefined,
      barcode: barcode || undefined,
      discountPrice: salePrice ? parseFloat(salePrice) : undefined,
      costPrice: costPrice ? parseFloat(costPrice) : undefined,
      stockQuantity: hasVariants ? undefined : parseInt(stockQuantity) || 0,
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
      const existingImages: ProductImageInput[] = [];
      const newFiles: File[] = [];

      if (mainFile) {
        newFiles.push(mainFile);
      } else if (mainPreview?.startsWith("http")) {
        existingImages.push({
          url: mainPreview,
          publicId: mainPublicId ?? undefined,
          isPrimary: true,
          displayOrder: 0,
          materialId: mainMaterialId,
        });
      }

      galleryItems.forEach((item, i) => {
        if (item.file) {
          newFiles.push(item.file);
        } else if (item.preview.startsWith("http")) {
          existingImages.push({
            url: item.preview,
            publicId: item.publicId ?? undefined,
            altText: item.altText || undefined,
            isPrimary: false,
            displayOrder: existingImages.length + i,
            materialId: item.materialId,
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
        ...(hasVariants ? {} : { stockQuantity: parseInt(stockQuantity) || 0 }),
        minStockLevel: parseInt(minStockLevel) || 0,
        sku: sku || undefined,
        barcode: barcode || undefined,
        weight: weight ? parseFloat(weight) : undefined,
        status: overrideStatus ?? status,
        isFeatured,
        hasVariants,
        metaTitle: metaTitle || undefined,
        metaDescription: metaDesc || undefined,
        categoryId,
        // Always send the array (even empty) so the backend can distinguish
        // "user cleared all images" from "user didn't touch images". Without this,
        // deleting the last image would silently no-op on the server.
        images: existingImages,
        // For new products: create Material records for ALL selected materials
        ...(!isEdit && materials.length > 0 && {
          materials: materials.map((value, idx): MaterialInput => {
            const local = localMaterials.find((m) => m.value === value);
            const constant = MATERIAL_OPTIONS.find((m) => m.value === value);
            return {
              value,
              label: local?.label ?? constant?.label ?? value,
              colorHex: local?.colorHex ?? constant?.color ?? null,
              displayOrder: local?.displayOrder ?? idx,
            };
          }),
        }),
      };

      if (isEdit && id) {
        // Materials are already persisted via the chip-level handlers
        // (addSuggestion / MaterialDialog). No batch create here — that used
        // to collide with variant-generation's auto-inserted Material rows.
        await updateProduct.mutateAsync({ id, payload, imageFiles: newFiles });
        toast.success(t("products.toast.updated"));
      } else {
        await createProduct.mutateAsync({ payload, imageFiles: newFiles });
        toast.success(t("products.toast.created"));
      }
      navigate("/quan-tri/san-pham");
    } catch (error) {
      toast.error(getErrorMessage(error));
      setUploadError(t("products.toast.saveFailed"));
    } finally {
      setUploading(false);
    }
  };

  const handleSave = () => buildAndSave();
  const handleSubmitForApproval = () => buildAndSave("PENDING_APPROVAL");

  const STATUS_LABELS: Record<string, string> = {
    ACTIVE: t("products.statusActive"),
    INACTIVE: t("products.statusInactive"),
    DRAFT: t("products.statusDraft"),
    PENDING_APPROVAL: t("products.statusPendingApproval"),
    DELETED: t("products.statusDeleted"),
  };

  const STATUS_CLASS: Record<string, string> = {
    ACTIVE: "bg-green-100 text-green-700 border-green-200",
    INACTIVE: "bg-gray-100 text-gray-500 border-gray-200",
    DRAFT: "bg-yellow-100 text-yellow-700 border-yellow-200",
    PENDING_APPROVAL: "bg-blue-100 text-blue-600 border-blue-200",
  };

  const statusLabel = STATUS_LABELS[status] ?? status;

  // ── Loading state ──
  if ((isEdit || duplicateId) && productLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">{t("products.dialog.loadingData")}</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* ── Page Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/quan-tri/san-pham")}
            className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="font-serif text-xl font-light">
            {isEdit ? t("products.dialog.editTitle") : duplicateId ? t("products.dialog.addTitle") : t("products.dialog.addTitle")}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {isEdit && slug && (
            <a
              href={`/san-pham/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <ExternalLink size={12} />
              {t("products.dialog.viewStore")}
            </a>
          )}
        </div>
      </div>

      {/* ── Tabs ── */}
      <Tabs defaultValue="basic">
        <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-auto p-0 gap-0">
          {["basic", "variants", "images", "seo"].map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[hsl(var(--brand))] data-[state=active] px-4 pb-2 pt-0 text-sm capitalize"
            >
              {tab === "basic"
                ? t("products.dialog.tabBasic")
                : tab === "variants"
                  ? t("products.dialog.tabVariants")
                  : tab === "images"
                    ? t("products.dialog.tabImages")
                    : t("products.dialog.tabSeo")}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* ── Basic Info ── */}
        <TabsContent value="basic" className="space-y-4 pt-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-light">{t("products.dialog.nameLabel")}</Label>
            <Input value={name} onChange={(e) => handleNameChange(e.target.value)} maxLength={200} placeholder={t("products.dialog.namePlaceholder")} className="rounded-none" />
            <p className={cn("text-xs", name.length >= 200 ? "text-destructive" : "text-muted-foreground")}>{name.length} / 200 {t("products.dialog.chars")}</p>
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-light">
              {t("products.dialog.shortDescLabel")} <span className="text-muted-foreground">({t("products.dialog.optional")})</span>
            </Label>
            <Textarea value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} rows={2} maxLength={300} className="rounded-none resize-none" placeholder={t("products.dialog.shortDescPlaceholder")} />
            <p className={cn("text-xs", shortDescription.length >= 300 ? "text-destructive" : "text-muted-foreground")}>{shortDescription.length} / 300 {t("products.dialog.chars")}</p>
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-light">{t("products.dialog.descLabel")}</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={1000} className="rounded-none resize-none" placeholder={t("products.dialog.descPlaceholder")} />
            <p className={cn("text-xs", description.length >= 1000 ? "text-destructive" : "text-muted-foreground")}>{description.length} / 1000 {t("products.dialog.chars")}</p>
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-light">{t("products.dialog.categoryLabel")}</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="rounded-none">
                <SelectValue placeholder={t("products.dialog.categoryPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* ── Materials: "Đã chọn" + "Gợi ý phổ biến" ── */}
          <div className="space-y-2">
            <Label className="text-sm font-light">
              {t("products.dialog.materialLabel")} <span className="text-muted-foreground">({t("products.dialog.optional")})</span>
            </Label>

            {selectedMaterials.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{t("products.materialSection.selected")}</p>
                <div className="flex flex-wrap gap-2">
                  {selectedMaterials.map((opt) => (
                    <div
                      key={opt.value}
                      className="inline-flex items-center border border-foreground bg-foreground/5 rounded-none text-sm font-light"
                    >
                      <span
                        title={opt.colorHex ? `${opt.label} (${opt.colorHex})` : opt.label}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5"
                      >
                        {opt.colorHex && (
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                            style={{ backgroundColor: opt.colorHex }}
                          />
                        )}
                        {opt.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => { setEditMaterial(opt); setMatDialogOpen(true); }}
                        className="p-1 hover:bg-muted transition-colors"
                        title={t("products.materialAction.edit")}
                      >
                        <Pencil className="w-3 h-3 text-muted-foreground" />
                      </button>
                      {canDeleteMaterial && (
                        <button
                          type="button"
                          onClick={() => setDeleteMaterialTarget(opt)}
                          className="p-1 hover:bg-destructive/10 transition-colors"
                          title={t("products.materialAction.delete")}
                        >
                          <X className="w-3 h-3 text-muted-foreground" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {suggestedMaterials.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{t("products.materialSection.suggested")}</p>
                <div className="flex flex-wrap gap-2">
                  {suggestedMaterials.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={createMaterialMut.isPending}
                      title={`${opt.label} (${opt.color})`}
                      onClick={() => addSuggestion(opt.value)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-dashed border-muted-foreground/50 rounded-none text-sm font-light text-muted-foreground hover:border-foreground hover:text-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                        style={{ backgroundColor: opt.color }}
                      />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => { setEditMaterial(null); setMatDialogOpen(true); }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-dashed border-muted-foreground/40 text-xs font-light text-muted-foreground hover:border-foreground hover:text-foreground transition-colors mt-1"
            >
              <Plus size={12} />
              {t("products.materialAction.add")}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-light">{t("products.dialog.skuLabel")}</Label>
              <Input value={sku} onChange={(e) => setSku(e.target.value)} maxLength={50} placeholder={t("products.dialog.skuPlaceholder")} className="rounded-none" />
              <p className={cn("text-xs", sku.length >= 50 ? "text-destructive" : "text-muted-foreground")}>{sku.length} / 50 {t("products.dialog.chars")}</p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-light">
                {t("products.dialog.barcodeLabel")} <span className="text-muted-foreground">({t("products.dialog.optional")})</span>
              </Label>
              <Input value={barcode} onChange={(e) => setBarcode(e.target.value)} maxLength={50} placeholder={t("products.dialog.barcodePlaceholder")} className="rounded-none" />
              <p className={cn("text-xs", barcode.length >= 50 ? "text-destructive" : "text-muted-foreground")}>{barcode.length} / 50 {t("products.dialog.chars")}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-light">{t("products.dialog.stockLabel")}</Label>
              <Input
                value={hasVariants ? String(fetchedProduct?.stockQuantity ?? 0) : stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                placeholder="0"
                type="number"
                className={cn("rounded-none", hasVariants && "bg-muted text-muted-foreground cursor-not-allowed")}
                disabled={hasVariants}
              />
              {hasVariants && (
                <p className="text-xs text-muted-foreground">{t("products.dialog.stockManagedByVariants")}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-light">{t("products.dialog.minStockLabel")}</Label>
              <Input value={minStockLevel} onChange={(e) => setMinStockLevel(e.target.value)} placeholder="0" type="number" className="rounded-none" />
            </div>
          </div>
          <div className="flex items-center gap-6">
            {canPublish ? (
              <div className="space-y-1.5">
                <Label className="text-sm font-light">{t("products.dialog.statusLabel")}</Label>
                <Select value={status} onValueChange={(val) => setStatus(val as ProductStatus)}>
                  <SelectTrigger className="rounded-none w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">{t("products.statusDraft")}</SelectItem>
                    <SelectItem value="ACTIVE">{t("products.statusActive")}</SelectItem>
                    <SelectItem value="INACTIVE">{t("products.statusInactive")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border", STATUS_CLASS[status] ?? "")}>
                  {statusLabel}
                </span>
                {status === "DRAFT" && isEdit && (
                  <p className="text-xs text-muted-foreground">{t("products.dialog.saveDraft")}</p>
                )}
              </div>
            )}
            <div className="flex items-center gap-3">
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              <Label className="text-sm font-light cursor-pointer" onClick={() => setIsFeatured((p) => !p)}>
                {t("products.dialog.featuredLabel")}
              </Label>
            </div>
          </div>
        </TabsContent>

        {/* ── Variants & Pricing ── */}
        <TabsContent value="variants" className="space-y-4 pt-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-light">{t("products.dialog.priceLabel")}</Label>
              <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" type="number" className="rounded-none" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-light">
                {t("products.dialog.salePriceLabel")} <span className="text-muted-foreground">({t("products.dialog.priceShort")})</span>
              </Label>
              <Input value={salePrice} onChange={(e) => setSalePrice(e.target.value)} placeholder="0" type="number" className="rounded-none" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-light">
                {t("products.dialog.costPriceLabel")} <span className="text-muted-foreground">({t("products.dialog.priceShort")})</span>
              </Label>
              <Input value={costPrice} onChange={(e) => setCostPrice(e.target.value)} placeholder="0" type="number" className="rounded-none" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-light">
              {t("products.dialog.weightLabel")} <span className="text-muted-foreground">({t("products.dialog.optional")})</span>
            </Label>
            <Input value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="0" type="number" className="rounded-none max-w-[200px]" />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-light">{t("products.dialog.hasVariantsLabel")}</Label>
              <p className="text-xs text-muted-foreground mt-0.5">{t("products.dialog.hasVariantsHelp")}</p>
            </div>
            <Switch checked={hasVariants} onCheckedChange={setHasVariants} />
          </div>
          {hasVariants && (
            <VariantManager
              productId={isEdit ? id : undefined}
              basePrice={parseFloat(price) || 0}
              baseSku={sku || slug}
              selectedMaterialValues={materials}
            />
          )}
        </TabsContent>

        {/* ── Images ── */}
        <TabsContent value="images" className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label className="text-sm font-light">{t("products.dialog.mainImageLabel")}</Label>
            <div
              onClick={() => mainImageRef.current?.click()}
              className="border-2 border-dashed border-border rounded-none flex flex-col items-center justify-center cursor-pointer hover:border-[hsl(var(--brand))] transition-colors relative overflow-hidden"
              style={{ height: mainPreview ? "auto" : "160px" }}
            >
              {mainPreview ? (
                <>
                  <img src={mainPreview} alt="Main" className="w-full max-h-48 object-contain" />
                  <div className="absolute inset-0 bg-black/0 hover:bg-black/20 transition-colors flex items-center justify-center">
                    <span className="text-white opacity-0 hover:opacity-100 text-xs font-medium">{t("products.dialog.changeImage")}</span>
                  </div>
                </>
              ) : (
                <>
                  <Upload size={28} className="text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">{t("products.dialog.uploadMainImage")}</p>
                  <p className="text-xs text-muted-foreground mt-1">{t("products.dialog.uploadHint")}</p>
                </>
              )}
            </div>
            <input ref={mainImageRef} type="file" accept="image/*" className="hidden" onChange={handleMainImage} />
            {/* Material picker for main image — only meaningful for already-saved images */}
            {mainPreview && (
              <div className="flex items-center gap-2">
                <Label className="text-xs font-light text-muted-foreground shrink-0">
                  Chất liệu liên kết:
                </Label>
                <select
                  value={mainMaterialId ?? ""}
                  onChange={(e) => setMainMaterialId(e.target.value || null)}
                  disabled={!!mainFile || pickableMaterials.length === 0}
                  title={
                    mainFile
                      ? "Lưu sản phẩm trước rồi gán chất liệu cho ảnh mới"
                      : pickableMaterials.length === 0
                        ? "Cần tạo chất liệu trước"
                        : ""
                  }
                  className="rounded-none text-xs h-8 px-2 border border-input bg-background disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">— Không gán (ảnh dùng chung) —</option>
                  {pickableMaterials.map((m) => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-light">
              {t("products.dialog.galleryLabel")} <span className="text-muted-foreground">({t("products.dialog.maxImages")})</span>
            </Label>
            <div className="flex flex-wrap gap-3">
              {galleryItems.map((item, i) => (
                <div key={i} className="flex flex-col gap-1 w-20">
                  <div className="relative w-20 h-20 border border-border rounded-none overflow-hidden">
                    <img src={item.preview} alt={item.altText} className="w-full h-full object-cover" />
                    <button
                      onClick={() => removeGallery(i)}
                      className="absolute top-0.5 right-0.5 bg-black/60 rounded-full w-4 h-4 flex items-center justify-center hover:bg-black/80 transition-colors"
                    >
                      <X size={10} className="text-white" />
                    </button>
                  </div>
                  <div className="flex gap-0.5 justify-center">
                    <button
                      onClick={() => moveGallery(i, -1)}
                      disabled={i === 0}
                      className="w-5 h-5 flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                    >
                      <ChevronUpIcon size={12} />
                    </button>
                    <button
                      onClick={() => moveGallery(i, 1)}
                      disabled={i === galleryItems.length - 1}
                      className="w-5 h-5 flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                    >
                      <ChevronDownIcon size={12} />
                    </button>
                  </div>
                  <Input
                    value={item.altText}
                    onChange={(e) => updateGalleryAlt(i, e.target.value)}
                    maxLength={125}
                    placeholder={t("products.dialog.imageAltPlaceholder")}
                    className="rounded-none text-[10px] h-6 px-1"
                  />
                  {/* Material picker — disabled for new uploads until first save */}
                  <select
                    value={item.materialId ?? ""}
                    onChange={(e) => updateGalleryMaterialId(i, e.target.value || null)}
                    disabled={!!item.file || pickableMaterials.length === 0}
                    title={
                      item.file
                        ? "Lưu sản phẩm trước rồi gán chất liệu"
                        : pickableMaterials.length === 0
                          ? "Cần tạo chất liệu trước"
                          : "Chất liệu liên kết với ảnh này"
                    }
                    className="rounded-none text-[10px] h-6 px-1 border border-input bg-background disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">Không gán</option>
                    {pickableMaterials.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                </div>
              ))}
              {galleryItems.length < 8 && (
                <button
                  onClick={() => galleryRef.current?.click()}
                  className="w-20 h-20 border-2 border-dashed border-border rounded-none flex flex-col items-center justify-center text-muted-foreground hover:border-[hsl(var(--brand))] hover:text-[hsl(var(--brand))] transition-colors"
                >
                  <Plus size={18} />
                  <span className="text-[10px] mt-1">{t("products.dialog.addGallery")}</span>
                </button>
              )}
            </div>
            <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" onChange={handleGallery} />
            <p className="text-xs text-muted-foreground">{t("products.dialog.galleryHint")}</p>
          </div>
        </TabsContent>

        {/* ── SEO ── */}
        <TabsContent value="seo" className="space-y-4 pt-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-light">{t("products.dialog.metaTitleLabel")}</Label>
            <Input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} maxLength={70} placeholder={t("products.dialog.metaTitlePlaceholder")} className="rounded-none" />
            <p className={cn("text-xs", metaTitle.length >= 70 ? "text-destructive" : "text-muted-foreground")}>{metaTitle.length} / 70 {t("products.dialog.chars")}</p>
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-light">{t("products.dialog.metaDescLabel")}</Label>
            <Textarea value={metaDesc} onChange={(e) => setMetaDesc(e.target.value)} rows={3} className="rounded-none resize-none" placeholder={t("products.dialog.metaDescPlaceholder")} maxLength={160} />
            <p className={cn("text-xs", metaDesc.length >= 160 ? "text-destructive" : "text-muted-foreground")}>{metaDesc.length} / 160 {t("products.dialog.chars")}</p>
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-light">{t("products.dialog.slugLabel")}</Label>
            <div className="flex items-center gap-0">
              <span className="h-10 flex items-center px-3 bg-muted border border-r-0 border-input text-xs text-muted-foreground">
                /san-pham/
              </span>
              <Input value={slug} onChange={(e) => setSlug(e.target.value)} maxLength={200} className="rounded-none flex-1" />
            </div>
            <p className={cn("text-xs", slug.length >= 200 ? "text-destructive" : "text-muted-foreground")}>{slug.length} / 200 {t("products.dialog.chars")}</p>
          </div>
        </TabsContent>
      </Tabs>

      {/* ── Footer Buttons ── */}
      <div className="flex items-center justify-end gap-2 border-t border-border pt-4 pb-8">
        {uploadError && (
          <p className="text-xs text-destructive text-right pr-1 self-center">{uploadError}</p>
        )}
        <Button variant="ghost" onClick={() => navigate("/quan-tri/san-pham")} className="rounded-none font-light">
          {t("products.dialog.cancel")}
        </Button>
        {!canPublish && (status === "DRAFT" || !isEdit) ? (
          <>
            <Button
              variant="outline"
              onClick={handleSave}
              disabled={uploading || isMutating}
              className="rounded-none px-4 font-light"
            >
              {uploading || isMutating ? (
                <>
                  <Loader2 size={14} className="animate-spin mr-2" />
                  {t("products.dialog.saving")}
                </>
              ) : (
                t("products.dialog.saveDraft")
              )}
            </Button>
            <Button
              onClick={handleSubmitForApproval}
              disabled={uploading || isMutating}
              className="rounded-none px-4 font-light min-w-[160px]"
              style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
            >
              {uploading || isMutating ? (
                <>
                  <Loader2 size={14} className="animate-spin mr-2" />
                  {uploading ? t("products.dialog.uploading") : t("products.dialog.submitting")}
                </>
              ) : (
                t("products.dialog.saveAndSubmit")
              )}
            </Button>
          </>
        ) : (
          <Button
            onClick={handleSave}
            disabled={uploading || isMutating}
            className="rounded-none px-6 font-light min-w-[120px]"
            style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
          >
            {uploading || isMutating ? (
              <>
                <Loader2 size={14} className="animate-spin mr-2" />
                {uploading ? t("products.dialog.uploading") : t("products.dialog.saving")}
              </>
            ) : (
              t("products.dialog.save")
            )}
          </Button>
        )}
      </div>

      {/* ── Material Dialog (create/edit) ── */}
      {matDialogOpen && (
        <MaterialDialog
          open={matDialogOpen}
          material={editMaterial}
          defaultProductId={isEdit ? id : undefined}
          onClose={() => { setMatDialogOpen(false); setEditMaterial(null); }}
          onSave={handleSaveMaterial}
          saving={createMaterialMut.isPending || updateMaterialMut.isPending}
        />
      )}

      {/* ── Material Delete Confirmation ── */}
      <AlertDialog open={!!deleteMaterialTarget} onOpenChange={(o) => !o && setDeleteMaterialTarget(null)}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">
              {t("products.materialDelete.title")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("products.materialDelete.description", { name: deleteMaterialTarget?.label })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light">{t("products.dialog.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteMaterial}
              disabled={deleteMaterialMut.isPending}
              className="rounded-none font-light bg-destructive hover:bg-destructive/90"
            >
              {deleteMaterialMut.isPending ? (
                <><Loader2 size={14} className="animate-spin mr-2" />{t("products.materialDelete.deleting")}</>
              ) : (
                t("products.materialDelete.confirm")
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
