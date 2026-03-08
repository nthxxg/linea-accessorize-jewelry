import { useState, useMemo, useRef } from "react";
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

// ─── Types ────────────────────────────────────────────────────────────────────

interface Category {
  id: string;
  name: string;
  parentId?: string;
  parentName?: string;
  iconUrl?: string;
  bannerUrl?: string;
  description?: string;
  productCount: number;
  isActive: boolean;
  displayOrder: number;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_CATEGORIES: Category[] = [
  { id: "1", name: "Earrings",         productCount: 48, isActive: true,  displayOrder: 1 },
  { id: "2", name: "Stud Earrings",    parentId: "1", parentName: "Earrings",  productCount: 22, isActive: true,  displayOrder: 1 },
  { id: "3", name: "Drop Earrings",    parentId: "1", parentName: "Earrings",  productCount: 18, isActive: true,  displayOrder: 2 },
  { id: "4", name: "Hoop Earrings",    parentId: "1", parentName: "Earrings",  productCount: 8,  isActive: false, displayOrder: 3 },
  { id: "5", name: "Necklaces",        productCount: 35, isActive: true,  displayOrder: 2 },
  { id: "6", name: "Pendants",         parentId: "5", parentName: "Necklaces", productCount: 20, isActive: true,  displayOrder: 1 },
  { id: "7", name: "Chains",           parentId: "5", parentName: "Necklaces", productCount: 15, isActive: true,  displayOrder: 2 },
  { id: "8", name: "Rings",            productCount: 29, isActive: true,  displayOrder: 3 },
  { id: "9", name: "Stacking Rings",   parentId: "8", parentName: "Rings",     productCount: 16, isActive: true,  displayOrder: 1 },
  { id: "10",name: "Statement Rings",  parentId: "8", parentName: "Rings",     productCount: 13, isActive: true,  displayOrder: 2 },
  { id: "11",name: "Bracelets",        productCount: 22, isActive: true,  displayOrder: 4 },
  { id: "12",name: "Cuffs",            parentId: "11", parentName: "Bracelets", productCount: 10, isActive: true,  displayOrder: 1 },
  { id: "13",name: "Chain Bracelets",  parentId: "11", parentName: "Bracelets", productCount: 12, isActive: false, displayOrder: 2 },
];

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
  onSave: (cat: Category) => void;
}

function CategoryDialog({ open, category, categories, defaultParentId, onClose, onSave }: CategoryDialogProps) {
  const isEdit = !!category;
  const [name, setName] = useState(category?.name ?? "");
  const [parentId, setParentId] = useState<string>(category?.parentId ?? defaultParentId ?? "none");
  const [description, setDescription] = useState(category?.description ?? "");
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [displayOrder, setDisplayOrder] = useState(String(category?.displayOrder ?? "1"));
  const [iconPreview, setIconPreview] = useState<string | null>(category?.iconUrl ?? null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(category?.bannerUrl ?? null);
  const [saving, setSaving] = useState(false);

  const iconRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);

  const topLevelCats = categories.filter((c) => !c.parentId && c.id !== category?.id);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    setSaving(false);
    const parent = topLevelCats.find((c) => c.id === parentId);
    onSave({
      id: category?.id ?? Date.now().toString(),
      name: name.trim(),
      parentId: parentId === "none" ? undefined : parentId,
      parentName: parent?.name,
      description: description || undefined,
      iconUrl: iconPreview ?? undefined,
      bannerUrl: bannerPreview ?? undefined,
      productCount: category?.productCount ?? 0,
      isActive,
      displayOrder: parseInt(displayOrder) || 1,
    });
  };

  const handleIcon = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setIconPreview(URL.createObjectURL(f));
  };

  const handleBanner = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setBannerPreview(URL.createObjectURL(f));
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[520px] !rounded-none max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg font-light">
            {isEdit ? "Edit Category" : "Add Category"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Name */}
          <div className="space-y-1.5">
            <Label className="text-sm font-light">
              Category Name <span className="text-destructive">*</span>
            </Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Earrings"
              className="rounded-none"
            />
          </div>

          {/* Parent */}
          <div className="space-y-1.5">
            <Label className="text-sm font-light">Parent Category</Label>
            <Select value={parentId} onValueChange={setParentId}>
              <SelectTrigger className="rounded-none">
                <SelectValue placeholder="None / Top Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None / Top Level</SelectItem>
                {topLevelCats.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label className="text-sm font-light">Description <span className="text-muted-foreground">(optional)</span></Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="rounded-none resize-none"
              placeholder="Short description for this category..."
            />
          </div>

          {/* Icon + Banner uploads */}
          <div className="grid grid-cols-2 gap-4">
            {/* Icon */}
            <div className="space-y-1.5">
              <Label className="text-sm font-light">Category Icon</Label>
              <div
                onClick={() => iconRef.current?.click()}
                className="border-2 border-dashed border-border rounded-none flex flex-col items-center justify-center cursor-pointer hover:border-[hsl(var(--gold))] transition-colors overflow-hidden"
                style={{ height: "80px" }}
              >
                {iconPreview ? (
                  <div className="relative w-full h-full group">
                    <img src={iconPreview} alt="icon" className="w-full h-full object-contain" />
                    <button
                      onClick={(e) => { e.stopPropagation(); setIconPreview(null); }}
                      className="absolute top-0.5 right-0.5 bg-black/60 rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={10} className="text-white" />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload size={18} className="text-muted-foreground mb-1" />
                    <span className="text-[10px] text-muted-foreground">80 × 80px</span>
                  </>
                )}
              </div>
              <input ref={iconRef} type="file" accept="image/*" className="hidden" onChange={handleIcon} />
            </div>

            {/* Banner */}
            <div className="space-y-1.5">
              <Label className="text-sm font-light">Banner Image</Label>
              <div
                onClick={() => bannerRef.current?.click()}
                className="border-2 border-dashed border-border rounded-none flex flex-col items-center justify-center cursor-pointer hover:border-[hsl(var(--gold))] transition-colors overflow-hidden"
                style={{ height: "80px" }}
              >
                {bannerPreview ? (
                  <div className="relative w-full h-full group">
                    <img src={bannerPreview} alt="banner" className="w-full h-full object-cover" />
                    <button
                      onClick={(e) => { e.stopPropagation(); setBannerPreview(null); }}
                      className="absolute top-0.5 right-0.5 bg-black/60 rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={10} className="text-white" />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload size={18} className="text-muted-foreground mb-1" />
                    <span className="text-[10px] text-muted-foreground">160 × 60px</span>
                  </>
                )}
              </div>
              <input ref={bannerRef} type="file" accept="image/*" className="hidden" onChange={handleBanner} />
            </div>
          </div>

          {/* Status + Display Order */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Switch checked={isActive} onCheckedChange={setIsActive} id="cat-active" />
              <Label htmlFor="cat-active" className="text-sm font-light cursor-pointer">
                {isActive ? "Active" : "Inactive"}
              </Label>
            </div>
            <div className="flex items-center gap-2 flex-1">
              <Label className="text-sm font-light whitespace-nowrap">Display Order</Label>
              <Input
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                type="number"
                min="1"
                className="rounded-none h-8 w-20 text-sm"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} className="rounded-none font-light">Cancel</Button>
          <Button
            onClick={handleSave}
            disabled={saving || !name.trim()}
            className="rounded-none px-6 font-light min-w-[100px]"
            style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
          >
            {saving ? <><Loader2 size={14} className="animate-spin mr-2" />Saving…</> : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>(MOCK_CATEGORIES);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editCat, setEditCat] = useState<Category | null>(null);
  const [defaultParent, setDefaultParent] = useState<string | undefined>();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const ordered = useMemo(() => buildOrderedList(categories), [categories]);

  const handleSave = (cat: Category) => {
    setCategories((prev) =>
      prev.find((c) => c.id === cat.id) ? prev.map((c) => (c.id === cat.id ? cat : c)) : [...prev, cat]
    );
    setDialogOpen(false);
    setEditCat(null);
    setDefaultParent(undefined);
  };

  const handleToggleActive = (id: string) => {
    setCategories((prev) => prev.map((c) => c.id === id ? { ...c, isActive: !c.isActive } : c));
  };

  const handleDelete = (id: string) => {
    // Also remove children
    setCategories((prev) => prev.filter((c) => c.id !== id && c.parentId !== id));
    setDeleteId(null);
  };

  const openAdd = () => { setEditCat(null); setDefaultParent(undefined); setDialogOpen(true); };
  const openEdit = (cat: Category) => { setEditCat(cat); setDefaultParent(undefined); setDialogOpen(true); };
  const openAddSub = (parentId: string) => { setEditCat(null); setDefaultParent(parentId); setDialogOpen(true); };

  const deleteName = categories.find((c) => c.id === deleteId)?.name ?? "";
  const hasChildren = !!categories.find((c) => c.parentId === deleteId);

  return (
    <div className="space-y-4">
      {/* ── Toolbar ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold text-foreground text-base">Categories</h2>
          <Badge variant="secondary" className="text-xs font-normal">{categories.length}</Badge>
        </div>
        <Button
          onClick={openAdd}
          className="h-9 rounded-none gap-1.5 font-light"
          style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
        >
          <Plus size={15} /> Add Category
        </Button>
      </div>

      {/* ── Table ── */}
      <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border">
              <tr className="text-left">
                <th className="pl-4 pr-2 py-3.5 w-8" />
                <th className="px-3 py-3.5 w-12 text-xs font-medium text-muted-foreground">Icon</th>
                <th className="px-3 py-3.5 text-xs font-medium text-muted-foreground">Name</th>
                <th className="px-3 py-3.5 text-xs font-medium text-muted-foreground hidden md:table-cell">Parent</th>
                <th className="px-3 py-3.5 text-xs font-medium text-muted-foreground text-center hidden sm:table-cell">Products</th>
                <th className="px-3 py-3.5 text-xs font-medium text-muted-foreground">Status</th>
                <th className="px-5 py-3.5 text-xs font-medium text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ordered.map((cat, i) => {
                const isChild = !!cat.parentId;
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
                        style={{ background: "hsl(var(--gold) / 0.1)" }}
                      >
                        {cat.iconUrl ? (
                          <img src={cat.iconUrl} alt={cat.name} className="w-full h-full object-cover rounded-md" />
                        ) : (
                          isChild
                            ? <Tag size={14} style={{ color: "hsl(var(--gold))" }} />
                            : <FolderOpen size={14} style={{ color: "hsl(var(--gold))" }} />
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
                      {cat.parentName ?? "—"}
                    </td>

                    {/* Products count */}
                    <td className="px-3 py-3 text-center hidden sm:table-cell">
                      <Badge variant="secondary" className="text-xs font-normal">
                        {cat.productCount}
                      </Badge>
                    </td>

                    {/* Status toggle */}
                    <td className="px-3 py-3">
                      <Switch
                        checked={cat.isActive}
                        onCheckedChange={() => handleToggleActive(cat.id)}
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
                            Edit
                          </DropdownMenuItem>
                          {!isChild && (
                            <DropdownMenuItem
                              onClick={() => openAddSub(cat.id)}
                              className="gap-2 text-sm cursor-pointer"
                            >
                              Add Subcategory
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => setDeleteId(cat.id)}
                            className="gap-2 text-sm cursor-pointer text-destructive focus:text-destructive"
                          >
                            Delete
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
        />
      )}

      {/* ── Delete Confirmation ── */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">Delete "{deleteName}"?</AlertDialogTitle>
            <AlertDialogDescription>
              {hasChildren
                ? `This will also delete all subcategories under "${deleteName}". This action cannot be undone.`
                : "This action cannot be undone."}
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
    </div>
  );
}
