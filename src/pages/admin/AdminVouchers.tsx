import { useState, useMemo, useRef } from "react";
import { format, isPast } from "date-fns";
import {
  Search, Plus, Copy, Edit2, Trash2, ChevronLeft, ChevronRight,
  CalendarIcon, Loader2, MoreHorizontal, RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from "@/components/ui/table";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Voucher {
  id: string; code: string;
  type: "percentage" | "fixed" | "free_shipping";
  value: number; maxCap?: number; minOrderValue: number;
  validFrom: string; validTo: string;
  usageLimit: number; usedCount: number; perUserLimit: number;
  categoryIds?: string[]; isActive: boolean; description?: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_CATEGORIES = [
  { id: "c1", name: "Rings" },
  { id: "c2", name: "Necklaces" },
  { id: "c3", name: "Earrings" },
  { id: "c4", name: "Bracelets" },
  { id: "c5", name: "Sets" },
];

const MOCK_VOUCHERS: Voucher[] = [
  { id: "v1",  code: "GOLD20OFF",    type: "percentage",    value: 20, maxCap: 200000, minOrderValue: 500000,  validFrom: "2026-01-01", validTo: "2026-12-31", usageLimit: 100,  usedCount: 45, perUserLimit: 1, isActive: true, description: "20% off for gold collection" },
  { id: "v2",  code: "WELCOME50K",   type: "fixed",         value: 50000,              minOrderValue: 300000,  validFrom: "2026-01-01", validTo: "2026-06-30", usageLimit: 500,  usedCount: 123, perUserLimit: 1, isActive: true },
  { id: "v3",  code: "FREESHIP",     type: "free_shipping", value: 0,                  minOrderValue: 200000,  validFrom: "2026-02-01", validTo: "2026-04-30", usageLimit: 0,    usedCount: 88,  perUserLimit: 2, isActive: true, categoryIds: ["c2", "c3"] },
  { id: "v4",  code: "NEWRING15",    type: "percentage",    value: 15,                 minOrderValue: 1000000, validFrom: "2026-03-01", validTo: "2026-03-31", usageLimit: 200,  usedCount: 67, perUserLimit: 1, isActive: true, categoryIds: ["c1"] },
  { id: "v5",  code: "SUMMER2025",   type: "percentage",    value: 25, maxCap: 500000, minOrderValue: 800000,  validFrom: "2025-06-01", validTo: "2025-08-31", usageLimit: 300,  usedCount: 300, perUserLimit: 1, isActive: false },
  { id: "v6",  code: "VIP100K",      type: "fixed",         value: 100000,             minOrderValue: 1000000, validFrom: "2026-01-15", validTo: "2026-07-15", usageLimit: 50,   usedCount: 12, perUserLimit: 1, isActive: true },
  { id: "v7",  code: "BIRTHDAY30",   type: "percentage",    value: 30, maxCap: 300000, minOrderValue: 500000,  validFrom: "2026-03-01", validTo: "2026-03-08", usageLimit: 100,  usedCount: 9,  perUserLimit: 1, isActive: false },
  { id: "v8",  code: "FREESHIPVIP",  type: "free_shipping", value: 0,                  minOrderValue: 500000,  validFrom: "2026-04-01", validTo: "2026-12-31", usageLimit: 0,    usedCount: 0,  perUserLimit: 5, isActive: true },
  { id: "v9",  code: "XMAS2025",     type: "fixed",         value: 200000,             minOrderValue: 2000000, validFrom: "2025-12-01", validTo: "2025-12-31", usageLimit: 150,  usedCount: 150, perUserLimit: 1, isActive: false },
  { id: "v10", code: "EARRINGS10",   type: "percentage",    value: 10,                 minOrderValue: 300000,  validFrom: "2026-02-14", validTo: "2026-05-14", usageLimit: 0,    usedCount: 34, perUserLimit: 3, isActive: true, categoryIds: ["c3"] },
  { id: "v11", code: "BDAY2026",     type: "fixed",         value: 150000,             minOrderValue: 700000,  validFrom: "2026-03-08", validTo: "2026-03-15", usageLimit: 30,   usedCount: 5,  perUserLimit: 1, isActive: true },
  { id: "v12", code: "NEWYEAR2025",  type: "percentage",    value: 15,                 minOrderValue: 400000,  validFrom: "2025-01-01", validTo: "2025-01-15", usageLimit: 500,  usedCount: 412, perUserLimit: 1, isActive: false },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const vnd = (n: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);

const getVoucherStatus = (v: Voucher): "expired" | "active" | "inactive" => {
  if (isPast(new Date(v.validTo))) return "expired";
  return v.isActive ? "active" : "inactive";
};

const generateCode = () =>
  Math.random().toString(36).substring(2, 10).toUpperCase();

const EMPTY_FORM = (): Omit<Voucher, "id"> => ({
  code: "", type: "percentage", value: 0, maxCap: undefined,
  minOrderValue: 0, validFrom: format(new Date(), "yyyy-MM-dd"),
  validTo: "", usageLimit: 0, usedCount: 0, perUserLimit: 1,
  categoryIds: [], isActive: true, description: "",
});

const PAGE_SIZE = 10;

// ─── Status Badge ─────────────────────────────────────────────────────────────

const VoucherStatusBadge = ({ v }: { v: Voucher }) => {
  const s = getVoucherStatus(v);
  if (s === "active")   return <Badge className="bg-green-50 text-green-700 border-green-200 hover:bg-green-50">Active</Badge>;
  if (s === "expired")  return <Badge className="bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/10">Expired</Badge>;
  return <Badge variant="secondary">Inactive</Badge>;
};

const TypeBadge = ({ type }: { type: Voucher["type"] }) => {
  if (type === "percentage")   return <Badge className="bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-50">Percentage</Badge>;
  if (type === "fixed")        return <Badge className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50">Fixed Amount</Badge>;
  return <Badge className="bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-50">Free Shipping</Badge>;
};

// ─── Date Picker Helper ───────────────────────────────────────────────────────

interface MiniDatePickerProps {
  value: string; onChange: (v: string) => void; placeholder?: string;
}
function MiniDatePicker({ value, onChange, placeholder = "Pick a date" }: MiniDatePickerProps) {
  const [open, setOpen] = useState(false);
  const date = value ? new Date(value) : undefined;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
          <CalendarIcon size={14} className="mr-2" />
          {date ? format(date, "dd/MM/yyyy") : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 z-[200]" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={d => { onChange(d ? format(d, "yyyy-MM-dd") : ""); setOpen(false); }}
          className="p-3 pointer-events-auto"
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminVouchers() {
  const { toast } = useToast();

  const [vouchers, setVouchers] = useState<Voucher[]>(MOCK_VOUCHERS);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  // ── Dialog state ──────────────────────────────────────────────────────────
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Voucher | null>(null);
  const [saving, setSaving] = useState(false);

  // ── Form state ────────────────────────────────────────────────────────────
  const [form, setForm] = useState<Omit<Voucher, "id">>(EMPTY_FORM());
  const [catPopOpen, setCatPopOpen] = useState(false);

  // ── Filtered + paged ──────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return vouchers.filter(v => {
      const matchSearch = !q || v.code.toLowerCase().includes(q) || (v.description ?? "").toLowerCase().includes(q);
      const matchType = typeFilter === "all" || v.type === typeFilter;
      const s = getVoucherStatus(v);
      const matchStatus = statusFilter === "all" || s === statusFilter;
      return matchSearch && matchType && matchStatus;
    });
  }, [vouchers, search, typeFilter, statusFilter]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ── Open dialog ───────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditingVoucher(null);
    setForm(EMPTY_FORM());
    setDialogOpen(true);
  };

  const openEdit = (v: Voucher) => {
    setEditingVoucher(v);
    const { id, ...rest } = v;
    setForm({ ...rest });
    setDialogOpen(true);
  };

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = () => {
    if (!form.code.trim()) return;
    setSaving(true);
    setTimeout(() => {
      if (editingVoucher) {
        setVouchers(vs => vs.map(v => v.id === editingVoucher.id ? { ...form, id: editingVoucher.id } : v));
        toast({ title: "Voucher updated" });
      } else {
        setVouchers(vs => [{ ...form, id: `v${Date.now()}`, usedCount: 0 }, ...vs]);
        toast({ title: "Voucher created" });
      }
      setSaving(false);
      setDialogOpen(false);
    }, 700);
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = () => {
    if (!deleteTarget) return;
    setVouchers(vs => vs.filter(v => v.id !== deleteTarget.id));
    toast({ title: "Voucher deleted" });
    setDeleteTarget(null);
  };

  // ── Copy code ─────────────────────────────────────────────────────────────
  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code).then(() => toast({ title: `Copied: ${code}` }));
  };

  // ── Form helpers ──────────────────────────────────────────────────────────
  const setF = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) =>
    setForm(f => ({ ...f, [key]: val }));

  const toggleCategory = (id: string) => {
    const cur = form.categoryIds ?? [];
    setF("categoryIds", cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]);
  };

  return (
    <div className="p-6 space-y-6">
      {/* ── Header / Toolbar ── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Vouchers</h1>
          <Badge variant="secondary" className="font-normal">{vouchers.length} total</Badge>
        </div>
        <div className="relative w-60">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search vouchers…" className="pl-9" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <Select value={typeFilter} onValueChange={v => { setTypeFilter(v); setPage(1); }}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="percentage">Percentage</SelectItem>
            <SelectItem value="fixed">Fixed Amount</SelectItem>
            <SelectItem value="free_shipping">Free Shipping</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={openAdd} className="bg-[hsl(var(--gold))] hover:bg-[hsl(var(--gold)/0.85)] text-white border-0 gap-2">
          <Plus size={15} /> Add Voucher
        </Button>
      </div>

      {/* ── Table ── */}
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead>Code</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead>Min Order</TableHead>
              <TableHead>Valid Period</TableHead>
              <TableHead className="text-right">Usage</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right w-12">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paged.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-12">No vouchers found.</TableCell></TableRow>
            ) : paged.map(v => (
              <TableRow key={v.id}>
                <TableCell>
                  <span className="font-mono font-bold text-foreground tracking-wide">{v.code}</span>
                </TableCell>
                <TableCell><TypeBadge type={v.type} /></TableCell>
                <TableCell className="font-medium">
                  {v.type === "percentage" ? `${v.value}%${v.maxCap ? ` (cap ${vnd(v.maxCap)})` : ""}` :
                   v.type === "fixed" ? vnd(v.value) : "Free"}
                </TableCell>
                <TableCell className="text-muted-foreground">{vnd(v.minOrderValue)}</TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {v.validFrom}<br /><span className="text-xs">→ {v.validTo}</span>
                </TableCell>
                <TableCell className="text-right text-sm">
                  <span className="font-medium">{v.usedCount}</span>
                  <span className="text-muted-foreground"> / {v.usageLimit === 0 ? "∞" : v.usageLimit}</span>
                </TableCell>
                <TableCell><VoucherStatusBadge v={v} /></TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal size={15} /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEdit(v)} className="gap-2"><Edit2 size={14} /> Edit</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => copyCode(v.code)} className="gap-2"><Copy size={14} /> Copy Code</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => setDeleteTarget(v)} className="text-destructive gap-2"><Trash2 size={14} /> Delete</DropdownMenuItem>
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
          <span>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" disabled={page === 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={16} /></Button>
            <Button variant="outline" size="icon" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={16} /></Button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          ADD / EDIT DIALOG
      ══════════════════════════════════════════════════ */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[560px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingVoucher ? "Edit Voucher" : "Add Voucher"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
            {/* Code + Generate */}
            <div className="space-y-1.5">
              <Label>Voucher Code <span className="text-destructive">*</span></Label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. GOLD20OFF"
                  value={form.code}
                  onChange={e => setF("code", e.target.value.toUpperCase())}
                  className="font-mono uppercase"
                />
                <Button variant="outline" type="button" className="shrink-0 gap-1.5" onClick={() => setF("code", generateCode())}>
                  <RefreshCw size={13} /> Generate
                </Button>
              </div>
            </div>

            {/* Discount Type */}
            <div className="space-y-2">
              <Label>Discount Type</Label>
              <RadioGroup
                value={form.type}
                onValueChange={v => setF("type", v as Voucher["type"])}
                className="flex flex-wrap gap-4"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="percentage" id="pct" />
                  <Label htmlFor="pct" className="font-normal cursor-pointer">Percentage</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="fixed" id="fix" />
                  <Label htmlFor="fix" className="font-normal cursor-pointer">Fixed Amount</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="free_shipping" id="fs" />
                  <Label htmlFor="fs" className="font-normal cursor-pointer">Free Shipping</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Conditional discount fields */}
            {form.type === "percentage" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Discount % <span className="text-destructive">*</span></Label>
                  <Input type="number" min={1} max={100} value={form.value} onChange={e => setF("value", Number(e.target.value))} placeholder="e.g. 20" />
                </div>
                <div className="space-y-1.5">
                  <Label>Max Cap (₫) <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <Input type="number" min={0} value={form.maxCap ?? ""} onChange={e => setF("maxCap", e.target.value === "" ? undefined : Number(e.target.value))} placeholder="e.g. 200000" />
                </div>
              </div>
            )}
            {form.type === "fixed" && (
              <div className="space-y-1.5">
                <Label>Discount Amount (₫) <span className="text-destructive">*</span></Label>
                <Input type="number" min={0} value={form.value} onChange={e => setF("value", Number(e.target.value))} placeholder="e.g. 50000" />
              </div>
            )}

            {/* Min Order */}
            <div className="space-y-1.5">
              <Label>Minimum Order Value (₫)</Label>
              <Input type="number" min={0} value={form.minOrderValue} onChange={e => setF("minOrderValue", Number(e.target.value))} placeholder="e.g. 500000" />
            </div>

            {/* Date range */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Valid From <span className="text-destructive">*</span></Label>
                <MiniDatePicker value={form.validFrom} onChange={v => setF("validFrom", v)} />
              </div>
              <div className="space-y-1.5">
                <Label>Valid To <span className="text-destructive">*</span></Label>
                <MiniDatePicker value={form.validTo} onChange={v => setF("validTo", v)} placeholder="End date" />
              </div>
            </div>

            {/* Usage limits */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Usage Limit</Label>
                <Input type="number" min={0} value={form.usageLimit} onChange={e => setF("usageLimit", Number(e.target.value))} />
                <p className="text-xs text-muted-foreground">0 = unlimited</p>
              </div>
              <div className="space-y-1.5">
                <Label>Per User Limit</Label>
                <Input type="number" min={1} value={form.perUserLimit} onChange={e => setF("perUserLimit", Number(e.target.value))} />
              </div>
            </div>

            {/* Applicable Categories */}
            <div className="space-y-1.5">
              <Label>Applicable Categories <span className="text-muted-foreground font-normal">(empty = all)</span></Label>
              <Popover open={catPopOpen} onOpenChange={setCatPopOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start font-normal text-left">
                    {(form.categoryIds?.length ?? 0) === 0
                      ? <span className="text-muted-foreground">All categories</span>
                      : MOCK_CATEGORIES.filter(c => form.categoryIds?.includes(c.id)).map(c => c.name).join(", ")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-64 p-2 z-[200]" align="start">
                  <div className="space-y-1">
                    {MOCK_CATEGORIES.map(cat => (
                      <label key={cat.id} className="flex items-center gap-2.5 px-2 py-1.5 rounded hover:bg-muted cursor-pointer text-sm">
                        <Checkbox
                          checked={form.categoryIds?.includes(cat.id) ?? false}
                          onCheckedChange={() => toggleCategory(cat.id)}
                        />
                        {cat.name}
                      </label>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            {/* Status switch */}
            <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Status</p>
                <p className="text-xs text-muted-foreground">{form.isActive ? "Voucher is active and can be applied" : "Voucher is disabled"}</p>
              </div>
              <Switch checked={form.isActive} onCheckedChange={v => setF("isActive", v)} />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label>Description / Note <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Textarea placeholder="Internal note about this voucher…" value={form.description ?? ""} onChange={e => setF("description", e.target.value)} rows={2} />
            </div>
          </div>

          <DialogFooter className="mt-2">
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={handleSave}
              disabled={saving || !form.code.trim() || !form.validFrom || !form.validTo}
              className="bg-[hsl(var(--gold))] hover:bg-[hsl(var(--gold)/0.85)] text-white border-0 gap-2"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : null}
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete AlertDialog ── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Voucher</AlertDialogTitle>
            <AlertDialogDescription>
              This voucher will be permanently deleted and can no longer be applied at checkout.
              {deleteTarget && <span className="block mt-1 font-mono font-semibold text-foreground">{deleteTarget.code}</span>}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
