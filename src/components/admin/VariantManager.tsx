import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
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
import Trash2 from "lucide-react/dist/esm/icons/trash-2";
import Plus from "lucide-react/dist/esm/icons/plus";
import Pencil from "lucide-react/dist/esm/icons/pencil";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import { toast } from "sonner";
import {
  useAdminVariants,
  useCreateVariant,
  useUpdateVariant,
  useBulkDeleteVariants,
  useGenerateVariants,
  useMaterials,
  useSizes,
  useCreateSize,
  useUpdateSize,
  useDeleteSize,
} from "@/hooks/useAdminQueries";
import { usePermission } from "@/hooks/usePermission";
import { SizeDialog, type SizeFormData } from "@/components/admin/SizeDialog";
import { MATERIAL_OPTIONS } from "@/constants/materials";
import { SIZE_PRESETS, getSizePresetUnit, type SizePresetKey } from "@/constants/sizes";
import { getErrorMessage } from "@/services/apiClient";
import type { ProductVariant, Size as SizeType } from "@/types/api.types";
import { Checkbox } from "@/components/ui/checkbox";
import X from "lucide-react/dist/esm/icons/x";
import { cn } from "@/lib/utils";

interface VariantManagerProps {
  productId: string | undefined;
  basePrice: number;
  baseSku: string;
  selectedMaterialValues: string[];
}

const VariantManager = ({ productId, basePrice, baseSku, selectedMaterialValues }: VariantManagerProps) => {
  const { t } = useTranslation("admin");
  const { data: variants, isLoading } = useAdminVariants(productId);
  const createVariant = useCreateVariant();
  const updateVariant = useUpdateVariant();
  const bulkDeleteVariants = useBulkDeleteVariants();
  const generateVariants = useGenerateVariants();

  // Load materials and sizes from API (product-scoped), fallback to hardcoded constants
  const { data: rawApiMaterials = [] } = useMaterials(productId || undefined, true);
  const { data: rawApiSizes = [] } = useSizes(productId || undefined, true);

  // Derive materials from existing variants when no Material DB records exist
  const variantDerivedMaterials = (() => {
    if (rawApiMaterials.length > 0) return [];
    const matSet = new Set<string>();
    for (const v of (variants ?? [])) {
      for (const attr of v.attributes) {
        if (attr.name === "Material") matSet.add(attr.value);
      }
    }
    return Array.from(matSet);
  })();

  const apiMaterials = rawApiMaterials.length > 0
    ? rawApiMaterials
    : variantDerivedMaterials.length > 0
      ? variantDerivedMaterials.map((value, i) => ({
          id: value,
          productId: productId || "",
          value,
          label: MATERIAL_OPTIONS.find((m) => m.value === value)?.label ?? value,
          colorHex: MATERIAL_OPTIONS.find((m) => m.value === value)?.color ?? null,
          displayOrder: i,
          isActive: true,
          createdAt: "",
          updatedAt: "",
        }))
      : MATERIAL_OPTIONS.map((m) => ({
          id: m.value,
          productId: productId || "",
          value: m.value,
          label: m.label,
          colorHex: m.color,
          displayOrder: 0,
          isActive: true,
          createdAt: "",
          updatedAt: "",
        }));

  // Size preset selection (optional suggestions, not category-gated)
  const [sizePreset, setSizePreset] = useState<SizePresetKey | "">("");
  const fallbackSizeValues = sizePreset ? SIZE_PRESETS[sizePreset].values : [];
  const fallbackUnit = sizePreset ? getSizePresetUnit(sizePreset) : "mm";

  // Derive sizes from existing variants when no Size DB records exist
  const variantDerivedSizes = (() => {
    if (rawApiSizes.length > 0) return [];
    const sizeSet = new Set<string>();
    for (const v of (variants ?? [])) {
      for (const attr of v.attributes) {
        if (attr.name === "Size") sizeSet.add(attr.value);
      }
    }
    return Array.from(sizeSet);
  })();

  const apiSizes = rawApiSizes.length > 0
    ? rawApiSizes
    : variantDerivedSizes.length > 0
      ? variantDerivedSizes.map((v, i) => ({
          id: v,
          productId: productId || "",
          value: v,
          unit: fallbackUnit,
          displayOrder: i,
          isActive: true,
          createdAt: "",
          updatedAt: "",
        }))
      : fallbackSizeValues.map((v, i) => ({
          id: v,
          productId: productId || "",
          value: v,
          unit: fallbackUnit,
          displayOrder: i,
          isActive: true,
          createdAt: "",
          updatedAt: "",
        }));

  // State for generate form
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);

  const sizes = apiSizes.map((s) => s.value);
  const sizeUnit = apiSizes[0]?.unit;

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStock, setEditStock] = useState("");
  const [editSku, setEditSku] = useState("");

  // Manual add state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSku, setNewSku] = useState("");
  const [newStock, setNewStock] = useState("0");
  const [newAttrName, setNewAttrName] = useState("Size");
  const [newAttrValue, setNewAttrValue] = useState("");

  // Multi-select state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // ── Permissions ──
  const { can } = usePermission();
  const canDeleteSize = can("size:delete");

  // Filter materials to only those selected on the Basic tab
  const filteredMaterials = apiMaterials.filter((m) => selectedMaterialValues.includes(m.value));

  // ── Size CRUD state ──
  const [sizeDialogOpen, setSizeDialogOpen] = useState(false);
  const [editSize, setEditSize] = useState<SizeType | null>(null);
  const [deleteSizeTarget, setDeleteSizeTarget] = useState<SizeType | null>(null);
  const createSizeMut = useCreateSize();
  const updateSizeMut = useUpdateSize();
  const deleteSizeMut = useDeleteSize();

  const handleSaveSize = async (data: SizeFormData & { id?: string }) => {
    try {
      if (data.id) {
        await updateSizeMut.mutateAsync({
          id: data.id,
          payload: { value: data.value, unit: data.unit, displayOrder: data.displayOrder },
        });
        toast.success(t("variantManager.sizeToast.updated"));
      } else {
        await createSizeMut.mutateAsync({ productId: productId, value: data.value!, unit: data.unit, displayOrder: data.displayOrder });
        toast.success(t("variantManager.sizeToast.created"));
      }
      setSizeDialogOpen(false);
      setEditSize(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleDeleteSize = async () => {
    if (!deleteSizeTarget) return;
    try {
      await deleteSizeMut.mutateAsync(deleteSizeTarget.id);
      setSelectedSizes((prev) => prev.filter((v) => v !== deleteSizeTarget.value));
      toast.success(t("variantManager.sizeToast.deleted"));
      setDeleteSizeTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  if (!productId) {
    return (
      <div className="text-center py-8 border-2 border-dashed border-border">
        <p className="text-sm text-muted-foreground">{t("variantManager.saveFirst")}</p>
      </div>
    );
  }

  const handleGenerate = () => {
    if (selectedMaterials.length === 0 && selectedSizes.length === 0) {
      toast.error(t("variantManager.selectAxisRequired"));
      return;
    }
    if (selectedSizes.length > 0 && selectedMaterials.length === 0) {
      toast.error(t("variantManager.sizesRequireMaterials"));
      return;
    }
    const axes: Record<string, string[]> = {};
    if (selectedSizes.length > 0) axes["Size"] = selectedSizes;
    if (selectedMaterials.length > 0) axes["Material"] = selectedMaterials;

    generateVariants.mutate(
      { productId, axes, basePrice, baseSku },
      {
        onSuccess: (data) => {
          toast.success(t("variantManager.generatedCount", { count: data.length }));
        },
        onError: (err: any) => {
          toast.error(err.response?.data?.message ?? t("variantManager.selectAxisRequired"));
        },
      },
    );
  };

  const handleBulkDelete = () => {
    if (!productId || selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    bulkDeleteVariants.mutate(
      { productId, variantIds: ids },
      {
        onSuccess: () => {
          toast.success(t("variantManager.toastBulkDeleted", { count: ids.length }));
          setSelectedIds(new Set());
          setDeleteConfirmOpen(false);
        },
        onError: (err: any) => {
          toast.error(err.response?.data?.message ?? t("variantManager.toastBulkDeleteFailed"));
          setDeleteConfirmOpen(false);
        },
      },
    );
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (!variants) return;
    if (selectedIds.size === variants.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(variants.map((v) => v.id)));
    }
  };

  const startEdit = (v: ProductVariant) => {
    setEditingId(v.id);
    setEditStock(String(v.stockQuantity));
    setEditSku(v.sku);
  };

  const saveEdit = (variantId: string) => {
    updateVariant.mutate(
      {
        productId,
        variantId,
        payload: {
          sku: editSku,
          stockQuantity: Number(editStock),
        },
      },
      {
        onSuccess: () => {
          setEditingId(null);
          toast.success(t("variantManager.toastVariantUpdated"));
        },
        onError: (err: any) => toast.error(err.response?.data?.message ?? t("variantManager.toastUpdateFailed")),
      },
    );
  };

  const toggleActive = (v: ProductVariant) => {
    updateVariant.mutate({
      productId,
      variantId: v.id,
      payload: { isActive: !v.isActive },
    });
  };

  const handleAddManual = () => {
    if (!newSku || !newAttrValue) {
      toast.error("Vui lòng nhập SKU và ít nhất một thuộc tính");
      return;
    }
    createVariant.mutate(
      {
        productId,
        payload: {
          sku: newSku,
          price: basePrice,
          stockQuantity: Number(newStock) || 0,
          attributes: [{ name: newAttrName, value: newAttrValue }],
        },
      },
      {
        onSuccess: () => {
          toast.success(t("variantManager.toastVariantCreated"));
          setShowAddForm(false);
          setNewSku("");
          setNewStock("0");
          setNewAttrValue("");
        },
        onError: (err: any) => toast.error(err.response?.data?.message ?? t("variantManager.toastCreateFailed")),
      },
    );
  };

  const variantLabel = (v: ProductVariant) =>
    v.attributes.map((a) => a.value).join(" · ");

  return (
    <div className="space-y-6">
      {/* Generate section */}
      <div className="space-y-4">
        <h4 className="text-sm font-medium">{t("variantManager.generateTitle")}</h4>

        {/* Material selection (read-only — CRUD is on the Basic tab) */}
        <div className="space-y-2">
          <Label className="text-sm font-light">{t("variantManager.materialsLabel")}</Label>
          {filteredMaterials.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {filteredMaterials.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() =>
                    setSelectedMaterials((prev) =>
                      prev.includes(m.value)
                        ? prev.filter((x) => x !== m.value)
                        : [...prev, m.value],
                    )
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 border rounded-none text-sm font-light transition-colors",
                    selectedMaterials.includes(m.value)
                      ? "border-foreground bg-foreground/5"
                      : "border-border hover:border-foreground",
                  )}
                >
                  {m.colorHex && (
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: m.colorHex }}
                    />
                  )}
                  {m.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              {t("variantManager.noMaterialsSelected")}
            </p>
          )}
        </div>

        {/* Size selection — always visible, with optional preset suggestions */}
        <div className="space-y-2">
          <Label className="text-sm font-light">
            {t("variantManager.sizesLabel", { unit: sizeUnit ?? "" })}
          </Label>

          {/* Size preset dropdown */}
          <Select value={sizePreset || "none"} onValueChange={(v) => setSizePreset(v === "none" ? "" : v as SizePresetKey)}>
            <SelectTrigger className="rounded-none h-8 text-xs w-56">
              <SelectValue placeholder={t("variantManager.sizePresetPlaceholder")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{t("variantManager.sizePresetNone")}</SelectItem>
              {(Object.entries(SIZE_PRESETS) as [SizePresetKey, typeof SIZE_PRESETS[SizePresetKey]][]).map(([key, preset]) => (
                <SelectItem key={key} value={key}>{preset.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Validation: sizes require materials */}
          {selectedSizes.length > 0 && filteredMaterials.length === 0 && (
            <p className="text-xs text-destructive">
              {t("variantManager.sizesRequireMaterials")}
            </p>
          )}

          {sizes.length > 0 ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                {apiSizes.map((s) => (
                  <div
                    key={s.id}
                    className={cn(
                      "inline-flex items-center border text-xs font-light transition-colors",
                      selectedSizes.includes(s.value)
                        ? "border-foreground bg-foreground/5"
                        : "border-border hover:border-foreground",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedSizes((prev) =>
                          prev.includes(s.value) ? prev.filter((x) => x !== s.value) : [...prev, s.value],
                        )
                      }
                      className="px-2 py-1 min-w-[2rem]"
                    >
                      {s.value}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setEditSize(s); setSizeDialogOpen(true); }}
                      className="p-0.5 hover:bg-muted transition-colors"
                      title={t("variantManager.editAction")}
                    >
                      <Pencil className="w-2.5 h-2.5 text-muted-foreground" />
                    </button>
                    {canDeleteSize && (
                      <button
                        type="button"
                        onClick={() => setDeleteSizeTarget(s)}
                        className="p-0.5 hover:bg-destructive/10 transition-colors"
                        title={t("variantManager.deleteAction")}
                      >
                        <X className="w-2.5 h-2.5 text-muted-foreground" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => { setEditSize(null); setSizeDialogOpen(true); }}
                  className="min-w-[2.5rem] px-2 py-1 border border-dashed border-muted-foreground/40 text-xs font-light text-muted-foreground hover:border-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
                >
                  <Plus className="h-3 w-3" />
                  {t("variantManager.addSize")}
                </button>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs h-6 rounded-none"
                  onClick={() => setSelectedSizes(apiSizes.map((s) => s.value))}
                >
                  {t("variantManager.selectAll")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs h-6 rounded-none"
                  onClick={() => setSelectedSizes([])}
                >
                  {t("variantManager.clearAll")}
                </Button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => { setEditSize(null); setSizeDialogOpen(true); }}
              className="min-w-[2.5rem] px-2 py-1 border border-dashed border-muted-foreground/40 text-xs font-light text-muted-foreground hover:border-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
            >
              <Plus className="h-3 w-3" />
              {t("variantManager.addSize")}
            </button>
          )}
        </div>

        <Button
          size="sm"
          className="rounded-none text-xs"
          onClick={handleGenerate}
          disabled={generateVariants.isPending || (selectedMaterials.length === 0 && selectedSizes.length === 0)}
        >
          {generateVariants.isPending ? (
            <Loader2 className="h-3 w-3 animate-spin mr-1" />
          ) : null}
          {t("variantManager.generateButton")}
          {selectedMaterials.length > 0 || selectedSizes.length > 0
            ? ` (${(selectedMaterials.length || 1) * (selectedSizes.length || 1)})`
            : ""}
        </Button>
      </div>

      <Separator />

      {/* Variant list */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium">
            {t("variantManager.variantsTitle")} {variants ? `(${variants.length})` : ""}
          </h4>
          <Button
            variant="outline"
            size="sm"
            className="rounded-none text-xs gap-1"
            onClick={() => setShowAddForm(!showAddForm)}
          >
            <Plus className="h-3 w-3" />
            {t("variantManager.addManually")}
          </Button>
        </div>

        {/* Manual add form */}
        {showAddForm && (
          <div className="border border-border p-3 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">{t("variantManager.skuLabel")}</Label>
                <Input value={newSku} onChange={(e) => setNewSku(e.target.value)} className="rounded-none h-8 text-xs" placeholder={t("variantManager.skuPlaceholder")} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("variantManager.stockLabel")}</Label>
                <Input value={newStock} onChange={(e) => setNewStock(e.target.value)} type="number" className="rounded-none h-8 text-xs" placeholder="0" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">{t("variantManager.attrNameLabel")}</Label>
                <Select value={newAttrName} onValueChange={setNewAttrName}>
                  <SelectTrigger className="rounded-none h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Size">{t("variantManager.sizeOption")}</SelectItem>
                    <SelectItem value="Material">{t("variantManager.materialOption")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("variantManager.attrValueLabel")}</Label>
                <Input value={newAttrValue} onChange={(e) => setNewAttrValue(e.target.value)} className="rounded-none h-8 text-xs" placeholder={t("variantManager.attrValuePlaceholder")} />
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" className="rounded-none text-xs h-7" onClick={handleAddManual} disabled={createVariant.isPending}>
                {t("variantManager.addButton")}
              </Button>
              <Button variant="ghost" size="sm" className="rounded-none text-xs h-7" onClick={() => setShowAddForm(false)}>
                {t("variantManager.cancelButton")}
              </Button>
            </div>
          </div>
        )}

        {/* Bulk action bar */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-3 px-3 py-2 bg-muted/50 border border-border text-xs">
            <span className="font-medium">{t("variantManager.bulkSelected", { count: selectedIds.size })}</span>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-none text-xs h-6 gap-1"
              onClick={() => setSelectedIds(new Set())}
            >
              <X className="h-3 w-3" />
              {t("variantManager.deselectButton")}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="rounded-none text-xs h-6 gap-1 ml-auto"
              onClick={() => setDeleteConfirmOpen(true)}
            >
              <Trash2 className="h-3 w-3" />
              {t("variantManager.deleteSelectedButton", { count: selectedIds.size })}
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : !variants || variants.length === 0 ? (
          <div className="text-center py-6 text-sm text-muted-foreground">
            {t("variantManager.empty")}
          </div>
        ) : (
          <div className="border border-border divide-y divide-border">
            {/* Header */}
            <div className="grid grid-cols-[auto_1fr_auto_auto_auto] gap-2 px-3 py-2 bg-muted/50 text-xs font-medium items-center">
              <Checkbox
                checked={
                  selectedIds.size === variants.length
                    ? true
                    : selectedIds.size > 0
                      ? "indeterminate"
                      : false
                }
                onCheckedChange={toggleSelectAll}
                className="h-3.5 w-3.5"
              />
              <span>{t("variantManager.colVariant")}</span>
              <span className="w-28">{t("variantManager.colSku")}</span>
              <span className="w-16">{t("variantManager.colStock")}</span>
              <span className="w-14">{t("variantManager.colActive")}</span>
            </div>
            {/* Rows */}
            {variants.map((v) => (
              <div
                key={v.id}
                className={`grid grid-cols-[auto_1fr_auto_auto_auto] gap-2 px-3 py-2 items-center text-xs ${
                  !v.isActive ? "opacity-50" : ""
                } ${selectedIds.has(v.id) ? "bg-primary/5" : ""}`}
              >
                <Checkbox
                  checked={selectedIds.has(v.id)}
                  onCheckedChange={() => toggleSelect(v.id)}
                  className="h-3.5 w-3.5"
                />
                <div className="flex items-center gap-1.5 min-w-0">
                  {v.attributes.map((a) => (
                    <Badge key={a.name} variant="outline" className="text-[10px] px-1.5 py-0 rounded-none font-light whitespace-nowrap">
                      {a.name}: {a.value}
                    </Badge>
                  ))}
                </div>

                {editingId === v.id ? (
                  <>
                    <Input value={editSku} onChange={(e) => setEditSku(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveEdit(v.id); }} className="w-28 h-7 rounded-none text-xs" />
                    <Input value={editStock} onChange={(e) => setEditStock(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveEdit(v.id); }} type="number" className="w-16 h-7 rounded-none text-xs" />
                    <div className="w-14 flex items-center gap-1">
                      <Button size="sm" className="h-6 text-[10px] rounded-none" onClick={() => saveEdit(v.id)}>
                        {t("variantManager.saveButton")}
                      </Button>
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setEditingId(null)}>
                        ×
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="w-28 truncate font-mono text-[11px] cursor-pointer hover:text-foreground text-muted-foreground" onClick={() => startEdit(v)}>
                      {v.sku}
                    </span>
                    <span className={`w-16 cursor-pointer hover:text-foreground ${v.stockQuantity <= 0 ? "text-destructive font-medium" : ""}`} onClick={() => startEdit(v)}>
                      {v.stockQuantity}
                    </span>
                    <div className="w-14">
                      <Switch checked={v.isActive} onCheckedChange={() => toggleActive(v)} className="scale-75" />
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bulk delete confirmation dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={(o) => !o && setDeleteConfirmOpen(false)}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">
              {t("variantManager.deleteDialogTitle", { count: selectedIds.size })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("variantManager.deleteDialogDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkDeleteVariants.isPending} className="rounded-none">
              {t("variantManager.deleteCancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              disabled={bulkDeleteVariants.isPending}
              className="rounded-none font-light bg-destructive hover:bg-destructive/90"
            >
              {bulkDeleteVariants.isPending ? (
                <><Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />{t("variantManager.deleting")}</>
              ) : (
                t("variantManager.deleteConfirm")
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Size Dialog (create/edit) ── */}
      {sizeDialogOpen && (
        <SizeDialog
          open={sizeDialogOpen}
          size={editSize}
          defaultProductId={productId}
          onClose={() => { setSizeDialogOpen(false); setEditSize(null); }}
          onSave={handleSaveSize}
          saving={createSizeMut.isPending || updateSizeMut.isPending}
        />
      )}

      {/* ── Size Delete Confirmation ── */}
      <AlertDialog open={!!deleteSizeTarget} onOpenChange={(o) => !o && setDeleteSizeTarget(null)}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">
              {t("variantManager.sizeDelete.title")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("variantManager.sizeDelete.description", { name: deleteSizeTarget?.value })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light">{t("variantManager.deleteCancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteSize}
              disabled={deleteSizeMut.isPending}
              className="rounded-none font-light bg-destructive hover:bg-destructive/90"
            >
              {deleteSizeMut.isPending ? (
                <><Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />{t("variantManager.deleting")}</>
              ) : (
                t("variantManager.sizeDelete.confirm")
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default VariantManager;
