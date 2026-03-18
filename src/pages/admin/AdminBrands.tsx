import { useState, useMemo, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { usePermission } from "@/hooks/usePermission";
import { Plus, Search, MoreHorizontal, Pencil, Trash2, X, Loader2 } from "lucide-react";
import { brandFormSchema, type BrandFormData } from "@/validations/adminSchemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { getErrorMessage } from "@/services/apiClient";
import { useBrands } from "@/hooks/useProductQueries";
import { useCreateBrand, useUpdateBrand, useDeleteBrand } from "@/hooks/useAdminQueries";
import type { Brand } from "@/types/api.types";

const PAGE_SIZE = 10;

// ─── Helpers ─────────────────────────────────────────────────────────────────

const generateSlug = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// ─── Component ────────────────────────────────────────────────────────────────
export default function AdminBrands() {
  const { can } = usePermission();
  const canDelete = can("brand:delete");
  const { data: brands = [], isLoading } = useBrands();
  const createBrand = useCreateBrand();
  const updateBrand = useUpdateBrand();
  const deleteBrand = useDeleteBrand();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [logoPreview, setLogoPreview] = useState("");

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<Brand | null>(null);

  const logoInputRef = useRef<HTMLInputElement>(null);

  const saving = createBrand.isPending || updateBrand.isPending;

  const form = useForm<BrandFormData>({
    resolver: zodResolver(brandFormSchema),
    defaultValues: { name: "", slug: "", description: "", logoUrl: "", isActive: true },
  });

  // ── Filtering & pagination ──────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return brands.filter(b =>
      b.name.toLowerCase().includes(q) ||
      (b.slug ?? "").toLowerCase().includes(q)
    );
  }, [brands, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Slug auto-gen from name
  const watchedName = form.watch("name");
  useEffect(() => {
    if (!slugTouched) {
      form.setValue("slug", generateSlug(watchedName));
    }
  }, [watchedName, slugTouched, form]);

  // ── Open dialog ─────────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditingBrand(null);
    form.reset({ name: "", slug: "", description: "", logoUrl: "", isActive: true });
    setSlugTouched(false);
    setLogoPreview("");
    setDialogOpen(true);
  };

  const openEdit = (brand: Brand) => {
    setEditingBrand(brand);
    form.reset({
      name: brand.name,
      slug: brand.slug ?? "",
      description: brand.description ?? "",
      logoUrl: brand.logoUrl ?? "",
      isActive: brand.isActive,
    });
    setSlugTouched(true);
    setLogoPreview(brand.logoUrl ?? "");
    setDialogOpen(true);
  };

  // ── Save ────────────────────────────────────────────────────────────────────
  const onValid = async (data: BrandFormData) => {
    const payload: Partial<Brand> = {
      name: data.name,
      slug: data.slug || undefined,
      description: data.description || undefined,
      logoUrl: logoPreview || undefined,
      isActive: data.isActive,
    };
    try {
      if (editingBrand) {
        await updateBrand.mutateAsync({ id: editingBrand.id, payload });
        toast.success("Brand updated");
      } else {
        await createBrand.mutateAsync(payload);
        toast.success("Brand created");
      }
      setDialogOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  // ── Delete ──────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteBrand.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      toast.success("Brand deleted");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  // ── Logo upload ──────────────────────────────────────────────────────────────
  const handleLogoFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => setLogoPreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-8 w-32" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-9 w-28" />
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-14">Logo</TableHead>
                <TableHead>Brand Name</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="w-10 h-10 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-14 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* ── Toolbar ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Brands</h1>
          <Badge variant="secondary" className="text-xs">{brands.length}</Badge>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
            <Input
              placeholder="Search brands..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 h-9 text-sm"
            />
          </div>
          <Button
            onClick={openAdd}
            className="h-9 px-4 text-sm font-medium"
            style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
          >
            <Plus size={15} className="mr-1.5" />
            Add Brand
          </Button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-14">Logo</TableHead>
              <TableHead>Brand Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-16 text-muted-foreground text-sm">
                  No brands found.
                </TableCell>
              </TableRow>
            ) : paginated.map((brand) => (
              <TableRow key={brand.id} className="hover:bg-muted/30 transition-colors">
                {/* Logo */}
                <TableCell>
                  {brand.logoUrl ? (
                    <img src={brand.logoUrl} alt={brand.name} className="w-10 h-10 rounded-full object-cover border border-border" />
                  ) : (
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm"
                      style={{ background: "hsl(var(--brand) / 0.15)", color: "hsl(var(--brand))" }}
                    >
                      {brand.name[0].toUpperCase()}
                    </div>
                  )}
                </TableCell>

                {/* Name */}
                <TableCell>
                  <div className="font-semibold text-foreground">{brand.name}</div>
                  {brand.description && (
                    <span className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                      {brand.description}
                    </span>
                  )}
                </TableCell>

                {/* Slug */}
                <TableCell className="text-muted-foreground text-sm">
                  {brand.slug ?? "—"}
                </TableCell>

                {/* Status */}
                <TableCell>
                  {brand.isActive
                    ? <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100 text-xs">Active</Badge>
                    : <Badge variant="secondary" className="text-xs text-muted-foreground">Inactive</Badge>
                  }
                </TableCell>

                {/* Actions */}
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal size={15} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-36">
                      <DropdownMenuItem onClick={() => openEdit(brand)}>
                        <Pencil size={13} className="mr-2" /> Edit
                      </DropdownMenuItem>
                      {canDelete && (
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => setDeleteTarget(brand)}
                        >
                          <Trash2 size={13} className="mr-2" /> Delete
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} brands
          </span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)} className="h-8 w-8 p-0">‹</Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <Button
                key={p} variant={p === page ? "default" : "outline"} size="sm"
                onClick={() => setPage(p)}
                className="h-8 w-8 p-0 text-xs"
                style={p === page ? { background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))", border: "none" } : {}}
              >
                {p}
              </Button>
            ))}
            <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="h-8 w-8 p-0">›</Button>
          </div>
        </div>
      )}

      {/* ── Add / Edit Dialog ── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{editingBrand ? "Edit Brand" : "Add Brand"}</DialogTitle>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onValid)} className="space-y-4 py-2">
            {/* Brand Name */}
            <div className="space-y-1.5">
              <Label htmlFor="brand-name">Brand Name <span className="text-destructive">*</span></Label>
              <Input
                id="brand-name"
                placeholder="e.g. Pandora"
                {...form.register("name")}
                className={form.formState.errors.name ? "border-destructive" : ""}
              />
              {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
            </div>

            {/* Slug */}
            <div className="space-y-1.5">
              <Label htmlFor="brand-slug">Slug</Label>
              <Input
                id="brand-slug"
                placeholder="e.g. pandora"
                {...form.register("slug", { onChange: () => setSlugTouched(true) })}
                className={form.formState.errors.slug ? "border-destructive" : ""}
              />
              {form.formState.errors.slug && <p className="text-xs text-destructive">{form.formState.errors.slug.message}</p>}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="brand-desc">Description</Label>
              <Textarea
                id="brand-desc"
                rows={3}
                placeholder="Brief brand description..."
                {...form.register("description")}
                className={form.formState.errors.description ? "border-destructive" : ""}
              />
              {form.formState.errors.description && <p className="text-xs text-destructive">{form.formState.errors.description.message}</p>}
            </div>

            {/* Logo upload */}
            <div className="space-y-1.5">
              <Label>Brand Logo</Label>
              <input
                type="file"
                accept="image/*"
                ref={logoInputRef}
                className="hidden"
                onChange={e => e.target.files?.[0] && handleLogoFile(e.target.files[0])}
              />
              {logoPreview ? (
                <div className="relative inline-block">
                  <img src={logoPreview} alt="Logo preview" className="w-20 h-20 rounded-lg object-cover border border-border" />
                  <button
                    type="button"
                    onClick={() => setLogoPreview("")}
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                  >
                    <X size={11} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="w-20 h-20 rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center gap-1 text-muted-foreground hover:border-foreground/40 transition-colors"
                >
                  <Plus size={18} />
                  <span className="text-xs">Upload</span>
                </button>
              )}
            </div>

            {/* Status */}
            <div className="flex items-center justify-between py-1">
              <Label htmlFor="brand-status">Active</Label>
              <Switch
                id="brand-status"
                checked={form.watch("isActive")}
                onCheckedChange={val => form.setValue("isActive", val)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
              <Button
                type="submit"
                disabled={saving}
                style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
              >
                {saving ? <><Loader2 size={14} className="mr-2 animate-spin" /> Saving…</> : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Delete AlertDialog ── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the brand from all associated products. Continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
