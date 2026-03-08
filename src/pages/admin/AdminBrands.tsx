import { useState, useMemo, useRef } from "react";
import { Plus, Search, MoreHorizontal, Pencil, Trash2, Globe, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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

// ─── Types ────────────────────────────────────────────────────────────────────
interface Brand {
  id: string;
  name: string;
  country?: string;
  websiteUrl?: string;
  logoUrl?: string;
  description?: string;
  productCount: number;
  isActive: boolean;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────
const INITIAL_BRANDS: Brand[] = [
  { id: "1", name: "Linea",        country: "Vietnam",     productCount: 48, isActive: true,  description: "Our in-house jewelry line." },
  { id: "2", name: "Pandora",      country: "Denmark",     productCount: 32, isActive: true,  websiteUrl: "https://pandora.net",   description: "Customisable charm jewelry." },
  { id: "3", name: "Swarovski",    country: "Austria",     productCount: 27, isActive: true,  websiteUrl: "https://swarovski.com", description: "Crystal jewelry & accessories." },
  { id: "4", name: "Tiffany & Co", country: "USA",         productCount: 19, isActive: true,  websiteUrl: "https://tiffany.com" },
  { id: "5", name: "Cartier",      country: "France",      productCount: 15, isActive: true,  websiteUrl: "https://cartier.com" },
  { id: "6", name: "Bulgari",      country: "Italy",       productCount: 12, isActive: true,  websiteUrl: "https://bulgari.com" },
  { id: "7", name: "Van Cleef",    country: "France",      productCount: 9,  isActive: false, websiteUrl: "https://vancleefarpels.com" },
  { id: "8", name: "Chopard",      country: "Switzerland", productCount: 7,  isActive: true,  description: "Luxury watches & jewelry." },
  { id: "9", name: "Harry Winston",country: "USA",         productCount: 5,  isActive: false },
  { id: "10",name: "Mikimoto",     country: "Japan",       productCount: 11, isActive: true,  description: "Finest cultured pearl jewelry." },
];

const PAGE_SIZE = 10;

// ─── Helpers ─────────────────────────────────────────────────────────────────
const emptyForm = (): Omit<Brand, "id" | "productCount"> & { logoPreview: string } => ({
  name: "", country: "", websiteUrl: "", description: "", logoUrl: "", logoPreview: "", isActive: true,
});

// ─── Component ────────────────────────────────────────────────────────────────
export default function AdminBrands() {
  const [brands, setBrands] = useState<Brand[]>(INITIAL_BRANDS);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<Brand | null>(null);

  const logoInputRef = useRef<HTMLInputElement>(null);

  // ── Filtering & pagination ──────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return brands.filter(b =>
      b.name.toLowerCase().includes(q) ||
      (b.country ?? "").toLowerCase().includes(q)
    );
  }, [brands, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ── Open dialog ─────────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditingBrand(null);
    setForm(emptyForm());
    setDialogOpen(true);
  };

  const openEdit = (brand: Brand) => {
    setEditingBrand(brand);
    setForm({
      name: brand.name,
      country: brand.country ?? "",
      websiteUrl: brand.websiteUrl ?? "",
      description: brand.description ?? "",
      logoUrl: brand.logoUrl ?? "",
      logoPreview: brand.logoUrl ?? "",
      isActive: brand.isActive,
    });
    setDialogOpen(true);
  };

  // ── Save ────────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    await new Promise(r => setTimeout(r, 600));
    if (editingBrand) {
      setBrands(prev => prev.map(b =>
        b.id === editingBrand.id
          ? { ...b, name: form.name, country: form.country || undefined, websiteUrl: form.websiteUrl || undefined, description: form.description || undefined, logoUrl: form.logoPreview || undefined, isActive: form.isActive }
          : b
      ));
    } else {
      const newBrand: Brand = {
        id: String(Date.now()),
        name: form.name,
        country: form.country || undefined,
        websiteUrl: form.websiteUrl || undefined,
        description: form.description || undefined,
        logoUrl: form.logoPreview || undefined,
        productCount: 0,
        isActive: form.isActive,
      };
      setBrands(prev => [newBrand, ...prev]);
    }
    setSaving(false);
    setDialogOpen(false);
  };

  // ── Delete ──────────────────────────────────────────────────────────────────
  const handleDelete = () => {
    if (!deleteTarget) return;
    setBrands(prev => prev.filter(b => b.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  // ── Logo upload ──────────────────────────────────────────────────────────────
  const handleLogoFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => setForm(f => ({ ...f, logoPreview: e.target?.result as string }));
    reader.readAsDataURL(file);
  };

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
            style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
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
              <TableHead>Country</TableHead>
              <TableHead>Products</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-16 text-muted-foreground text-sm">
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
                      style={{ background: "hsl(var(--gold) / 0.15)", color: "hsl(var(--gold))" }}
                    >
                      {brand.name[0].toUpperCase()}
                    </div>
                  )}
                </TableCell>

                {/* Name */}
                <TableCell>
                  <div className="font-semibold text-foreground">{brand.name}</div>
                  {brand.websiteUrl && (
                    <a href={brand.websiteUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mt-0.5 transition-colors">
                      <Globe size={11} /> {brand.websiteUrl.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                </TableCell>

                {/* Country */}
                <TableCell className="text-muted-foreground text-sm">
                  {brand.country ?? "—"}
                </TableCell>

                {/* Products */}
                <TableCell>
                  <Badge variant="outline" className="text-xs font-medium">{brand.productCount}</Badge>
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
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => setDeleteTarget(brand)}
                      >
                        <Trash2 size={13} className="mr-2" /> Delete
                      </DropdownMenuItem>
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
                style={p === page ? { background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))", border: "none" } : {}}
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

          <div className="space-y-4 py-2">
            {/* Brand Name */}
            <div className="space-y-1.5">
              <Label htmlFor="brand-name">Brand Name <span className="text-destructive">*</span></Label>
              <Input
                id="brand-name"
                placeholder="e.g. Pandora"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              />
            </div>

            {/* Country */}
            <div className="space-y-1.5">
              <Label htmlFor="brand-country">Country of Origin</Label>
              <Input
                id="brand-country"
                placeholder="e.g. Denmark"
                value={form.country}
                onChange={e => setForm(f => ({ ...f, country: e.target.value }))}
              />
            </div>

            {/* Website */}
            <div className="space-y-1.5">
              <Label htmlFor="brand-website">Website URL</Label>
              <Input
                id="brand-website"
                placeholder="https://example.com"
                value={form.websiteUrl}
                onChange={e => setForm(f => ({ ...f, websiteUrl: e.target.value }))}
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="brand-desc">Description</Label>
              <Textarea
                id="brand-desc"
                rows={3}
                placeholder="Brief brand description..."
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              />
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
              {form.logoPreview ? (
                <div className="relative inline-block">
                  <img src={form.logoPreview} alt="Logo preview" className="w-20 h-20 rounded-lg object-cover border border-border" />
                  <button
                    onClick={() => setForm(f => ({ ...f, logoPreview: "", logoUrl: "" }))}
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                  >
                    <X size={11} />
                  </button>
                </div>
              ) : (
                <button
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
                checked={form.isActive}
                onCheckedChange={val => setForm(f => ({ ...f, isActive: val }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button
              onClick={handleSave}
              disabled={saving || !form.name.trim()}
              style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
            >
              {saving ? <><Loader2 size={14} className="mr-2 animate-spin" /> Saving…</> : "Save"}
            </Button>
          </DialogFooter>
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
