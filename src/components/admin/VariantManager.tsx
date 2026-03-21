import { useState, useEffect } from "react";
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
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import { toast } from "sonner";
import { MATERIAL_OPTIONS } from "@/constants/materials";
import { getSizesForCategorySlug, getSizeCategoryKey } from "@/constants/sizes";
import {
  useAdminVariants,
  useCreateVariant,
  useUpdateVariant,
  useBulkDeleteVariants,
  useGenerateVariants,
} from "@/hooks/useAdminQueries";
import type { ProductVariant } from "@/types/api.types";
import { Checkbox } from "@/components/ui/checkbox";
import X from "lucide-react/dist/esm/icons/x";
import { formatVND } from "@/lib/utils";

interface VariantManagerProps {
  productId: string | undefined;
  categorySlug: string | undefined;
  basePrice: number;
  baseSku: string;
}

const VariantManager = ({ productId, categorySlug, basePrice, baseSku }: VariantManagerProps) => {
  const { data: variants, isLoading } = useAdminVariants(productId);
  const createVariant = useCreateVariant();
  const updateVariant = useUpdateVariant();
  const bulkDeleteVariants = useBulkDeleteVariants();
  const generateVariants = useGenerateVariants();

  // State for generate form
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);

  const sizes = getSizesForCategorySlug(categorySlug);
  const sizeCategory = getSizeCategoryKey(categorySlug);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [editStock, setEditStock] = useState("");
  const [editSku, setEditSku] = useState("");

  // Manual add state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSku, setNewSku] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newStock, setNewStock] = useState("0");
  const [newAttrName, setNewAttrName] = useState("Size");
  const [newAttrValue, setNewAttrValue] = useState("");

  // Multi-select state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  if (!productId) {
    return (
      <div className="text-center py-8 border-2 border-dashed border-border">
        <p className="text-sm text-muted-foreground">Save the product first, then manage variants here.</p>
      </div>
    );
  }

  const handleGenerate = () => {
    if (selectedMaterials.length === 0 && selectedSizes.length === 0) {
      toast.error("Select at least one option axis");
      return;
    }
    const axes: Record<string, string[]> = {};
    if (selectedSizes.length > 0) axes["Size"] = selectedSizes;
    if (selectedMaterials.length > 0) axes["Material"] = selectedMaterials;

    generateVariants.mutate(
      { productId, axes, basePrice, baseSku },
      {
        onSuccess: (data) => {
          toast.success(`Generated ${data.length} variants`);
        },
        onError: (err: any) => {
          toast.error(err.response?.data?.message ?? "Failed to generate variants");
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
          toast.success(`${ids.length} variant${ids.length > 1 ? "s" : ""} deleted`);
          setSelectedIds(new Set());
          setDeleteConfirmOpen(false);
        },
        onError: (err: any) => {
          toast.error(err.response?.data?.message ?? "Bulk delete failed");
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
    setEditPrice(String(v.price));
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
          price: Number(editPrice),
          stockQuantity: Number(editStock),
        },
      },
      {
        onSuccess: () => {
          setEditingId(null);
          toast.success("Variant updated");
        },
        onError: (err: any) => toast.error(err.response?.data?.message ?? "Update failed"),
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
    if (!newSku || !newPrice || !newAttrValue) {
      toast.error("Fill in SKU, price, and at least one attribute");
      return;
    }
    createVariant.mutate(
      {
        productId,
        payload: {
          sku: newSku,
          price: Number(newPrice),
          stockQuantity: Number(newStock) || 0,
          attributes: [{ name: newAttrName, value: newAttrValue }],
        },
      },
      {
        onSuccess: () => {
          toast.success("Variant created");
          setShowAddForm(false);
          setNewSku("");
          setNewPrice("");
          setNewStock("0");
          setNewAttrValue("");
        },
        onError: (err: any) => toast.error(err.response?.data?.message ?? "Create failed"),
      },
    );
  };

  const variantLabel = (v: ProductVariant) =>
    v.attributes.map((a) => a.value).join(" · ");

  return (
    <div className="space-y-6">
      {/* Generate section */}
      <div className="space-y-4">
        <h4 className="text-sm font-medium">Generate Variant Combinations</h4>

        {/* Material selection */}
        <div className="space-y-2">
          <Label className="text-sm font-light">Materials</Label>
          <div className="flex flex-wrap gap-2">
            {MATERIAL_OPTIONS.map((m) => (
              <button
                key={m.value}
                onClick={() =>
                  setSelectedMaterials((prev) =>
                    prev.includes(m.value)
                      ? prev.filter((x) => x !== m.value)
                      : [...prev, m.value],
                  )
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-xs font-light transition-colors ${
                  selectedMaterials.includes(m.value)
                    ? "border-foreground bg-foreground/5"
                    : "border-border hover:border-foreground"
                }`}
              >
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: m.color }}
                />
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Size selection (based on category) */}
        {sizes.length > 0 && (
          <div className="space-y-2">
            <Label className="text-sm font-light">
              Sizes {sizeCategory ? `(${sizeCategory})` : ""}
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {sizes.map((s) => (
                <button
                  key={s}
                  onClick={() =>
                    setSelectedSizes((prev) =>
                      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
                    )
                  }
                  className={`min-w-[2.5rem] px-2 py-1 border text-xs font-light transition-colors ${
                    selectedSizes.includes(s)
                      ? "border-foreground bg-foreground/5"
                      : "border-border hover:border-foreground"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-6 rounded-none"
                onClick={() => setSelectedSizes([...sizes])}
              >
                Select All
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-6 rounded-none"
                onClick={() => setSelectedSizes([])}
              >
                Clear
              </Button>
            </div>
          </div>
        )}

        <Button
          size="sm"
          className="rounded-none text-xs"
          onClick={handleGenerate}
          disabled={generateVariants.isPending || (selectedMaterials.length === 0 && selectedSizes.length === 0)}
        >
          {generateVariants.isPending ? (
            <Loader2 className="h-3 w-3 animate-spin mr-1" />
          ) : null}
          Generate Combinations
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
            Variants {variants ? `(${variants.length})` : ""}
          </h4>
          <Button
            variant="outline"
            size="sm"
            className="rounded-none text-xs gap-1"
            onClick={() => setShowAddForm(!showAddForm)}
          >
            <Plus className="h-3 w-3" />
            Add Manually
          </Button>
        </div>

        {/* Manual add form */}
        {showAddForm && (
          <div className="border border-border p-3 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">SKU</Label>
                <Input value={newSku} onChange={(e) => setNewSku(e.target.value)} className="rounded-none h-8 text-xs" placeholder="SKU" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Price</Label>
                <Input value={newPrice} onChange={(e) => setNewPrice(e.target.value)} type="number" className="rounded-none h-8 text-xs" placeholder="0" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Stock</Label>
                <Input value={newStock} onChange={(e) => setNewStock(e.target.value)} type="number" className="rounded-none h-8 text-xs" placeholder="0" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Attribute Name</Label>
                <Select value={newAttrName} onValueChange={setNewAttrName}>
                  <SelectTrigger className="rounded-none h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Size">Size</SelectItem>
                    <SelectItem value="Material">Material</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Attribute Value</Label>
                <Input value={newAttrValue} onChange={(e) => setNewAttrValue(e.target.value)} className="rounded-none h-8 text-xs" placeholder="e.g., 7 or Yellow Gold" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" className="rounded-none text-xs h-7" onClick={handleAddManual} disabled={createVariant.isPending}>
                Add
              </Button>
              <Button variant="ghost" size="sm" className="rounded-none text-xs h-7" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Bulk action bar */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-3 px-3 py-2 bg-muted/50 border border-border text-xs">
            <span className="font-medium">{selectedIds.size} selected</span>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-none text-xs h-6 gap-1"
              onClick={() => setSelectedIds(new Set())}
            >
              <X className="h-3 w-3" />
              Deselect
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="rounded-none text-xs h-6 gap-1 ml-auto"
              onClick={() => setDeleteConfirmOpen(true)}
            >
              <Trash2 className="h-3 w-3" />
              Delete Selected ({selectedIds.size})
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : !variants || variants.length === 0 ? (
          <div className="text-center py-6 text-sm text-muted-foreground">
            No variants yet. Generate combinations above or add manually.
          </div>
        ) : (
          <div className="border border-border divide-y divide-border">
            {/* Header */}
            <div className="grid grid-cols-[auto_1fr_auto_auto_auto_auto] gap-2 px-3 py-2 bg-muted/50 text-xs font-medium items-center">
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
              <span>Variant</span>
              <span className="w-28">SKU</span>
              <span className="w-24">Price</span>
              <span className="w-16">Stock</span>
              <span className="w-14">Active</span>
            </div>
            {/* Rows */}
            {variants.map((v) => (
              <div
                key={v.id}
                className={`grid grid-cols-[auto_1fr_auto_auto_auto_auto] gap-2 px-3 py-2 items-center text-xs ${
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
                    <Input value={editSku} onChange={(e) => setEditSku(e.target.value)} className="w-28 h-7 rounded-none text-xs" />
                    <Input value={editPrice} onChange={(e) => setEditPrice(e.target.value)} type="number" className="w-24 h-7 rounded-none text-xs" />
                    <Input value={editStock} onChange={(e) => setEditStock(e.target.value)} type="number" className="w-16 h-7 rounded-none text-xs" />
                    <div className="w-14 flex items-center gap-1">
                      <Button size="sm" className="h-6 text-[10px] rounded-none" onClick={() => saveEdit(v.id)}>
                        Save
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
                    <span className="w-24 cursor-pointer hover:text-foreground" onClick={() => startEdit(v)}>
                      {formatVND(v.price)}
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
              Delete {selectedIds.size} variant{selectedIds.size > 1 ? "s" : ""}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The selected variant{selectedIds.size > 1 ? "s" : ""} will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkDeleteVariants.isPending} className="rounded-none">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              disabled={bulkDeleteVariants.isPending}
              className="rounded-none font-light bg-destructive hover:bg-destructive/90"
            >
              {bulkDeleteVariants.isPending ? (
                <><Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />Deleting…</>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default VariantManager;
