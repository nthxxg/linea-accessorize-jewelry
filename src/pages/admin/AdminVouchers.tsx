import { useState, useMemo } from "react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
// Migrated from useToast to Sonner for consistent toast notifications
import { toast } from "sonner";
import {
  useAdminVouchers,
  useCreateVoucher,
  useUpdateVoucher,
  useDeleteVoucher,
} from "@/hooks/useAdminQueries";
import type { Voucher, VoucherType } from "@/types/api.types";

// ─── Type mapping helpers ────────────────────────────────────────────────────

type FormType = "percentage" | "fixed" | "free_shipping";

const toApiType = (t: FormType): VoucherType => {
  if (t === "percentage") return "PERCENTAGE";
  if (t === "fixed") return "FIXED_AMOUNT";
  return "FREE_SHIPPING";
};

const toFormType = (t: VoucherType): FormType => {
  if (t === "PERCENTAGE") return "percentage";
  if (t === "FIXED_AMOUNT") return "fixed";
  return "free_shipping";
};

// ─── Form type ───────────────────────────────────────────────────────────────

interface VoucherForm {
  code: string;
  type: FormType;
  value: number;
  maxDiscount?: number;
  minOrderValue: number;
  validFrom: string;
  validTo: string;
  usageLimit: number;
  isActive: boolean;
  description?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const vnd = (n: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);

const getVoucherStatus = (v: Voucher): "expired" | "active" | "inactive" => {
  if (isPast(new Date(v.validTo))) return "expired";
  return v.isActive ? "active" : "inactive";
};

const generateCode = () =>
  Math.random().toString(36).substring(2, 10).toUpperCase();

const EMPTY_FORM = (): VoucherForm => ({
  code: "", type: "percentage", value: 0, maxDiscount: undefined,
  minOrderValue: 0, validFrom: format(new Date(), "yyyy-MM-dd"),
  validTo: "", usageLimit: 0, isActive: true, description: "",
});

const PAGE_SIZE = 10;

// ─── Status Badge ─────────────────────────────────────────────────────────────

const VoucherStatusBadge = ({ v }: { v: Voucher }) => {
  const s = getVoucherStatus(v);
  if (s === "active")   return <Badge className="bg-green-50 text-green-700 border-green-200 hover:bg-green-50">Active</Badge>;
  if (s === "expired")  return <Badge className="bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/10">Expired</Badge>;
  return <Badge variant="secondary">Inactive</Badge>;
};

const TypeBadge = ({ type }: { type: VoucherType }) => {
  if (type === "PERCENTAGE")   return <Badge className="bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-50">Percentage</Badge>;
  if (type === "FIXED_AMOUNT") return <Badge className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50">Fixed Amount</Badge>;
  return <Badge className="bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-50">Free Shipping</Badge>;
};

// ─── Loading Skeleton ────────────────────────────────────────────────────────

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <TableRow key={i}>
          <TableCell><Skeleton className="h-4 w-24" /></TableCell>
          <TableCell><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
          <TableCell><Skeleton className="h-4 w-16" /></TableCell>
          <TableCell><Skeleton className="h-4 w-20" /></TableCell>
          <TableCell><Skeleton className="h-8 w-24" /></TableCell>
          <TableCell className="text-right"><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
          <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
          <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto rounded" /></TableCell>
        </TableRow>
      ))}
    </>
  );
}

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
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  // ── API hooks ──────────────────────────────────────────────────────────────
  const { data: vouchersResponse, isLoading } = useAdminVouchers({ page, limit: PAGE_SIZE });
  const createVoucher = useCreateVoucher();
  const updateVoucher = useUpdateVoucher();
  const deleteVoucher = useDeleteVoucher();

  const vouchers = vouchersResponse?.data ?? [];
  const pagination = vouchersResponse?.pagination;

  // ── Dialog state ──────────────────────────────────────────────────────────
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Voucher | null>(null);

  // ── Form state ────────────────────────────────────────────────────────────
  const [form, setForm] = useState<VoucherForm>(EMPTY_FORM());

  // ── Filtered + paged ──────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return vouchers.filter(v => {
      const matchSearch = !q || v.code.toLowerCase().includes(q);
      const matchType = typeFilter === "all" || toFormType(v.type) === typeFilter;
      const s = getVoucherStatus(v);
      const matchStatus = statusFilter === "all" || s === statusFilter;
      return matchSearch && matchType && matchStatus;
    });
  }, [vouchers, search, typeFilter, statusFilter]);

  const totalPages = pagination?.totalPages ?? Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered;

  // ── Open dialog ───────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditingVoucher(null);
    setForm(EMPTY_FORM());
    setDialogOpen(true);
  };

  const openEdit = (v: Voucher) => {
    setEditingVoucher(v);
    setForm({
      code: v.code,
      type: toFormType(v.type),
      value: v.value,
      maxDiscount: v.maxDiscount ?? undefined,
      minOrderValue: v.minOrderValue ?? 0,
      validFrom: v.validFrom,
      validTo: v.validTo,
      usageLimit: v.usageLimit ?? 0,
      isActive: v.isActive,
    });
    setDialogOpen(true);
  };

  // ── Save ──────────────────────────────────────────────────────────────────
  const saving = createVoucher.isPending || updateVoucher.isPending;

  const handleSave = () => {
    if (!form.code.trim()) return;
    const payload: Partial<Voucher> = {
      code: form.code,
      type: toApiType(form.type),
      value: form.value,
      maxDiscount: form.maxDiscount ?? null,
      minOrderValue: form.minOrderValue,
      usageLimit: form.usageLimit,
      validFrom: form.validFrom,
      validTo: form.validTo,
      isActive: form.isActive,
    };

    if (editingVoucher) {
      updateVoucher.mutate(
        { id: editingVoucher.id, payload },
        {
          onSuccess: () => {
            toast.success("Voucher updated");
            setDialogOpen(false);
          },
          onError: () => toast.error("Failed to update voucher"),
        },
      );
    } else {
      createVoucher.mutate(payload, {
        onSuccess: () => {
          toast.success("Voucher created");
          setDialogOpen(false);
        },
        onError: () => toast.error("Failed to create voucher"),
      });
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteVoucher.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success("Voucher deleted");
        setDeleteTarget(null);
      },
      onError: () => {
        toast.error("Failed to delete voucher");
        setDeleteTarget(null);
      },
    });
  };

  // ── Copy code ─────────────────────────────────────────────────────────────
  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code).then(() => toast.success(`Copied: ${code}`));
  };

  // ── Form helpers ──────────────────────────────────────────────────────────
  const setF = <K extends keyof VoucherForm>(key: K, val: VoucherForm[K]) =>
    setForm(f => ({ ...f, [key]: val }));

  return (
    <div className="p-6 space-y-6">
      {/* ── Header / Toolbar ── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Vouchers</h1>
          <Badge variant="secondary" className="font-normal">{pagination?.total ?? vouchers.length} total</Badge>
        </div>
        <div className="relative w-60">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search vouchers..." className="pl-9" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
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
            {isLoading ? (
              <TableSkeleton />
            ) : paged.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-12">No vouchers found.</TableCell></TableRow>
            ) : paged.map(v => (
              <TableRow key={v.id}>
                <TableCell>
                  <span className="font-mono font-bold text-foreground tracking-wide">{v.code}</span>
                </TableCell>
                <TableCell><TypeBadge type={v.type} /></TableCell>
                <TableCell className="font-medium">
                  {v.type === "PERCENTAGE" ? `${v.value}%${v.maxDiscount ? ` (cap ${vnd(v.maxDiscount)})` : ""}` :
                   v.type === "FIXED_AMOUNT" ? vnd(v.value) : "Free"}
                </TableCell>
                <TableCell className="text-muted-foreground">{vnd(v.minOrderValue ?? 0)}</TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {v.validFrom}<br /><span className="text-xs">{"\u2192"} {v.validTo}</span>
                </TableCell>
                <TableCell className="text-right text-sm">
                  <span className="font-medium">{v.usedCount}</span>
                  <span className="text-muted-foreground"> / {(v.usageLimit ?? 0) === 0 ? "\u221E" : v.usageLimit}</span>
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
          <span>Showing {(page - 1) * PAGE_SIZE + 1}{"\u2013"}{Math.min(page * PAGE_SIZE, pagination?.total ?? filtered.length)} of {pagination?.total ?? filtered.length}</span>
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
                onValueChange={v => setF("type", v as FormType)}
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
                  <Label>Max Cap ({"\u20AB"}) <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <Input type="number" min={0} value={form.maxDiscount ?? ""} onChange={e => setF("maxDiscount", e.target.value === "" ? undefined : Number(e.target.value))} placeholder="e.g. 200000" />
                </div>
              </div>
            )}
            {form.type === "fixed" && (
              <div className="space-y-1.5">
                <Label>Discount Amount ({"\u20AB"}) <span className="text-destructive">*</span></Label>
                <Input type="number" min={0} value={form.value} onChange={e => setF("value", Number(e.target.value))} placeholder="e.g. 50000" />
              </div>
            )}

            {/* Min Order */}
            <div className="space-y-1.5">
              <Label>Minimum Order Value ({"\u20AB"})</Label>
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

            {/* Usage limit */}
            <div className="space-y-1.5">
              <Label>Usage Limit</Label>
              <Input type="number" min={0} value={form.usageLimit} onChange={e => setF("usageLimit", Number(e.target.value))} />
              <p className="text-xs text-muted-foreground">0 = unlimited</p>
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
              <Textarea placeholder="Internal note about this voucher..." value={form.description ?? ""} onChange={e => setF("description", e.target.value)} rows={2} />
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
              {saving ? "Saving\u2026" : "Save"}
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
              {deleteVoucher.isPending ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
