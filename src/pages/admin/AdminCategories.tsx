import { useState, useMemo, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { usePermission } from "@/hooks/usePermission";
import {
  Plus,
  MoreHorizontal,
  GripVertical,
  Upload,
  X,
  Loader2,
  FolderOpen,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { getErrorMessage } from "@/services/apiClient";
import { useCategories } from "@/hooks/useProductQueries";
import { useCreateCategory, useUpdateCategory, useDeleteCategory } from "@/hooks/useAdminQueries";
import type { Category } from "@/types/api.types";
import { categoryFormSchema, type CategoryFormData } from "@/validations/adminSchemas";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const generateSlug = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// Ordered list: top-level categories interleaved with their children
function buildOrderedList(cats: Category[]): Category[] {
  const topLevel = cats.filter((c) => !c.parentId).sort((a, b) => a.displayOrder - b.displayOrder);
  const result: Category[] = [];
  for (const top of topLevel) {
    result.push(top);
    const children = cats.filter((c) => c.parentId === top.id).sort((a, b) => a.displayOrder - b.displayOrder);
    result.push(...children);
  }
  return result;
}

// ─── Add / Edit Dialog ────────────────────────────────────────────────────────

interface CategoryDialogProps {
  open: boolean;
  category: Category | null;
  categories: Category[];
  defaultParentId?: string;
  onClose: () => void;
  onSave: (data: Partial<Category> & { id?: string }) => void;
  saving: boolean;
}

function CategoryDialog({ open, category, categories, defaultParentId, onClose, onSave, saving }: CategoryDialogProps) {
  const { t } = useTranslation("admin");
  const isEdit = !!category;
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [parentId, setParentId] = useState<string>(category?.parentId ?? defaultParentId ?? "none");
  const [imagePreview, setImagePreview] = useState<string | null>(category?.imageUrl ?? null);

  const form = useForm<CategoryFormData>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: category?.name ?? "",
      slug: category?.slug ?? "",
      description: category?.description ?? "",
      imageUrl: category?.imageUrl ?? "",
      displayOrder: category?.displayOrder ?? 1,
      isActive: category?.isActive ?? true,
    },
  });

  const imageRef = useRef<HTMLInputElement>(null);
  const topLevelCats = categories.filter((c) => !c.parentId && c.id !== category?.id);

  const watchedName = form.watch("name");
  useEffect(() => {
    if (!slugTouched) {
      form.setValue("slug", generateSlug(watchedName));
    }
  }, [watchedName, slugTouched, form]);

  const onValid = (data: CategoryFormData) => {
    onSave({
      ...(category?.id ? { id: category.id } : {}),
      name: data.name,
      slug: data.slug || undefined,
      parentId: parentId === "none" ? undefined : parentId,
      description: data.description || undefined,
      imageUrl: imagePreview ?? undefined,
      isActive: data.isActive,
      displayOrder: data.displayOrder,
    });
  };

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setImagePreview(URL.createObjectURL(f));
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[520px] !rounded-none max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg font-light">
            {isEdit ? t("categories.dialog.editTitle") : t("categories.dialog.addTitle")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onValid)} className="space-y-4 py-1">
          {/* Name */}
          <div className="space-y-1.5">
            <Label className="text-sm font-light">
              {t("categories.dialog.nameLabel")} <span className="text-destructive">*</span>
            </Label>
            <Input
              {...form.register("name")}
              placeholder="VD: Bông Tai"
              className={cn("rounded-none", form.formState.errors.name && "border-destructive")}
            />
            {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
          </div>

          {/* Slug */}
          <div className="space-y-1.5">
            <Label className="text-sm font-light">{t("categories.dialog.slugLabel")}</Label>
            <Input
              {...form.register("slug", { onChange: () => setSlugTouched(true) })}
              placeholder="VD: bong-tai"
              className={cn("rounded-none", form.formState.errors.slug && "border-destructive")}
            />
            {form.formState.errors.slug && <p className="text-xs text-destructive">{form.formState.errors.slug.message}</p>}
          </div>

          {/* Parent */}
          <div className="space-y-1.5">
            <Label className="text-sm font-light">{t("categories.dialog.parentLabel")}</Label>
            <Select value={parentId} onValueChange={setParentId}>
              <SelectTrigger className="rounded-none">
                <SelectValue placeholder={t("categories.dialog.parentPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{t("categories.dialog.parentPlaceholder")}</SelectItem>
                {topLevelCats.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label className="text-sm font-light">{t("categories.dialog.descLabel")} <span className="text-muted-foreground">{t("categories.dialog.optional")}</span></Label>
            <Textarea
              {...form.register("description")}
              rows={2}
              className={cn("rounded-none resize-none", form.formState.errors.description && "border-destructive")}
              placeholder={t("categories.dialog.descPlaceholder")}
            />
            {form.formState.errors.description && <p className="text-xs text-destructive">{form.formState.errors.description.message}</p>}
          </div>

          {/* Image upload */}
          <div className="space-y-1.5">
            <Label className="text-sm font-light">{t("categories.dialog.imageLabel")}</Label>
            <div
              onClick={() => imageRef.current?.click()}
              className="border-2 border-dashed border-border rounded-none flex flex-col items-center justify-center cursor-pointer hover:border-[hsl(var(--brand))] transition-colors overflow-hidden"
              style={{ height: "80px", maxWidth: "200px" }}
            >
              {imagePreview ? (
                <div className="relative w-full h-full group">
                  <img src={imagePreview} alt="category" className="w-full h-full object-contain" />
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setImagePreview(null); }}
                    className="absolute top-0.5 right-0.5 bg-black/60 rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={10} className="text-white" />
                  </button>
                </div>
              ) : (
                <>
                  <Upload size={18} className="text-muted-foreground mb-1" />
                  <span className="text-[10px] text-muted-foreground">{t("categories.dialog.uploadHint")}</span>
                </>
              )}
            </div>
            <input ref={imageRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
          </div>

          {/* Status + Display Order */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Switch checked={form.watch("isActive")} onCheckedChange={(v) => form.setValue("isActive", v)} id="cat-active" />
              <Label htmlFor="cat-active" className="text-sm font-light cursor-pointer">
                {form.watch("isActive") ? t("categories.dialog.statusActive") : t("categories.dialog.statusInactive")}
              </Label>
            </div>
            <div className="flex items-center gap-2 flex-1">
              <Label className="text-sm font-light whitespace-nowrap">{t("categories.dialog.sortOrderLabel")}</Label>
              <Input
                {...form.register("displayOrder")}
                type="number"
                min="0"
                className="rounded-none h-8 w-20 text-sm"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} className="rounded-none font-light">{t("categories.dialog.cancel")}</Button>
            <Button
              type="submit"
              disabled={saving}
              className="rounded-none px-6 font-light min-w-[100px]"
              style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
            >
              {saving ? <><Loader2 size={14} className="animate-spin mr-2" />{t("categories.dialog.saving")}</> : t("categories.dialog.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminCategories() {
  const { t } = useTranslation("admin");
  const { can } = usePermission();
  const canDelete = can("category:delete");
  const { data: categories = [], isLoading } = useCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editCat, setEditCat] = useState<Category | null>(null);
  const [defaultParent, setDefaultParent] = useState<string | undefined>();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const ordered = useMemo(() => buildOrderedList(categories), [categories]);

  const isMutating = createCategory.isPending || updateCategory.isPending;

  const handleSave = async (data: Partial<Category> & { id?: string }) => {
    const { id, ...payload } = data;
    try {
      if (id) {
        await updateCategory.mutateAsync({ id, payload });
        toast.success(t("categories.toastUpdated"));
      } else {
        await createCategory.mutateAsync(payload);
        toast.success(t("categories.toastCreated"));
      }
      setDialogOpen(false);
      setEditCat(null);
      setDefaultParent(undefined);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleToggleActive = (cat: Category) => {
    updateCategory.mutate(
      { id: cat.id, payload: { isActive: !cat.isActive } },
      {
        onSuccess: () => toast.success(t("categories.toastUpdated")),
        onError: (error) => toast.error(getErrorMessage(error)),
      },
    );
  };

  const handleDelete = (id: string) => {
    deleteCategory.mutate(id, {
      onSuccess: () => {
        setDeleteId(null);
        toast.success(t("categories.toastDeleted"));
      },
      onError: (error) => toast.error(getErrorMessage(error)),
    });
  };

  const openAdd = () => { setEditCat(null); setDefaultParent(undefined); setDialogOpen(true); };
  const openEdit = (cat: Category) => { setEditCat(cat); setDefaultParent(undefined); setDialogOpen(true); };
  const openAddSub = (parentId: string) => { setEditCat(null); setDefaultParent(parentId); setDialogOpen(true); };

  const deleteName = categories.find((c) => c.id === deleteId)?.name ?? "";
  const hasChildren = !!categories.find((c) => c.parentId === deleteId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-9 w-36" />
        </div>
        <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ── Toolbar ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold text-foreground text-base">{t("categories.heading")}</h2>
          <Badge variant="secondary" className="text-xs font-normal">{categories.length}</Badge>
        </div>
        <Button
          onClick={openAdd}
          className="h-9 rounded-none gap-1.5 font-light"
          style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
        >
          <Plus size={15} /> {t("categories.addButton")}
        </Button>
      </div>

      {/* ── Table ── */}
      <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border">
              <tr className="text-left">
                <th className="pl-4 pr-2 py-3.5 w-8" />
                <th className="px-3 py-3.5 w-12 text-xs font-medium text-muted-foreground">{t("categories.colIcon")}</th>
                <th className="px-3 py-3.5 text-xs font-medium text-muted-foreground">{t("categories.colName")}</th>
                <th className="px-3 py-3.5 text-xs font-medium text-muted-foreground hidden md:table-cell">{t("categories.colParent")}</th>
                <th className="px-3 py-3.5 text-xs font-medium text-muted-foreground">{t("categories.colStatus")}</th>
                <th className="px-5 py-3.5 text-xs font-medium text-muted-foreground text-right">{t("categories.colActions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ordered.map((cat, i) => {
                const isChild = !!cat.parentId;
                const parentName = isChild ? categories.find((c) => c.id === cat.parentId)?.name : undefined;
                return (
                  <tr
                    key={cat.id}
                    className={cn(
                      "transition-colors hover:bg-muted/20",
                      i % 2 === 0 ? "bg-background" : "bg-muted/10"
                    )}
                  >
                    {/* Drag handle */}
                    <td className="pl-4 pr-2 py-3">
                      <GripVertical size={14} className="text-muted-foreground/40 cursor-grab" />
                    </td>

                    {/* Icon */}
                    <td className="px-3 py-3">
                      <div
                        className="w-8 h-8 rounded-md flex items-center justify-center overflow-hidden"
                        style={{ background: "hsl(var(--brand) / 0.1)" }}
                      >
                        {cat.imageUrl ? (
                          <img src={cat.imageUrl} alt={cat.name} className="w-full h-full object-cover rounded-md" />
                        ) : (
                          isChild
                            ? <Tag size={14} style={{ color: "hsl(var(--brand))" }} />
                            : <FolderOpen size={14} style={{ color: "hsl(var(--brand))" }} />
                        )}
                      </div>
                    </td>

                    {/* Name */}
                    <td className="px-3 py-3">
                      <div style={isChild ? { paddingLeft: "24px" } : undefined} className="flex items-center gap-1.5">
                        {isChild && <span className="text-muted-foreground text-xs">└</span>}
                        <span className={cn("font-medium text-foreground", isChild && "font-normal text-sm")}>
                          {cat.name}
                        </span>
                      </div>
                    </td>

                    {/* Parent */}
                    <td className="px-3 py-3 text-xs text-muted-foreground hidden md:table-cell">
                      {parentName ?? "—"}
                    </td>

                    {/* Status toggle */}
                    <td className="px-3 py-3">
                      <Switch
                        checked={cat.isActive}
                        onCheckedChange={() => handleToggleActive(cat)}
                        aria-label={`Toggle ${cat.name}`}
                      />
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="p-1.5 text-muted-foreground hover:text-foreground transition-colors rounded hover:bg-muted">
                            <MoreHorizontal size={16} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem
                            onClick={() => openEdit(cat)}
                            className="gap-2 text-sm cursor-pointer"
                          >
                            {t("categories.actionEdit")}
                          </DropdownMenuItem>
                          {!isChild && (
                            <DropdownMenuItem
                              onClick={() => openAddSub(cat.id)}
                              className="gap-2 text-sm cursor-pointer"
                            >
                              {t("categories.actionAddChild")}
                            </DropdownMenuItem>
                          )}
                          {canDelete && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeleteId(cat.id)}
                                className="gap-2 text-sm cursor-pointer text-destructive focus:text-destructive"
                              >
                                {t("categories.actionDelete")}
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
      </div>

      {/* ── Add/Edit Dialog ── */}
      {dialogOpen && (
        <CategoryDialog
          open={dialogOpen}
          category={editCat}
          categories={categories}
          defaultParentId={defaultParent}
          onClose={() => { setDialogOpen(false); setEditCat(null); setDefaultParent(undefined); }}
          onSave={handleSave}
          saving={isMutating}
        />
      )}

      {/* ── Delete Confirmation ── */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">{t("categories.deleteDialogTitleWithChildren", { name: deleteName })}</AlertDialogTitle>
            <AlertDialogDescription>
              {hasChildren
                ? t("categories.deleteDialogDescWithChildren", { name: deleteName })
                : t("categories.deleteDialogDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light">{t("categories.dialog.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && handleDelete(deleteId)}
              disabled={deleteCategory.isPending}
              className="rounded-none font-light bg-destructive hover:bg-destructive/90"
            >
              {deleteCategory.isPending ? <><Loader2 size={14} className="animate-spin mr-2" />{t("categories.deleting")}</> : t("categories.actionDelete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
