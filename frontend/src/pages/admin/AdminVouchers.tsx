import { useState, useMemo } from "react";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { useTranslation } from "react-i18next";
import { format, isPast } from "date-fns";
import {
  Search, Plus, Copy, Edit2, Trash2,
  CalendarIcon, Clock, Loader2, MoreHorizontal, RefreshCw,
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
import {
  cn,
  formatVND,
  formatVNDateTime,
  isoToVNFormParts,
  vnFormPartsToISO,
} from "@/lib/utils";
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
  value: string;
  maxDiscount: string;
  minOrderValue: string;
  validFrom: string;
  validTo: string;
  usageLimit: string;
  isActive: boolean;
  isPublic: boolean;
  description?: string;
}

type FormErrors = Partial<Record<keyof VoucherForm, string>>;

// ─── Helpers ─────────────────────────────────────────────────────────────────

const getVoucherStatus = (v: Voucher): "expired" | "active" | "inactive" => {
  if (isPast(new Date(v.validTo))) return "expired";
  return v.isActive ? "active" : "inactive";
};

const generateCode = () =>
  Math.random().toString(36).substring(2, 10).toUpperCase();

const EMPTY_FORM = (): VoucherForm => {
  const today = format(new Date(), "yyyy-MM-dd");
  return {
    code: "", type: "percentage", value: "",
    maxDiscount: "", minOrderValue: "",
    validFrom: vnFormPartsToISO(today, "00:00"),
    validTo: "",
    usageLimit: "", isActive: true, isPublic: false, description: "",
  };
};

const PAGE_SIZE = 10;

// ─── Status Badge ─────────────────────────────────────────────────────────────

const VoucherStatusBadge = ({ v }: { v: Voucher }) => {
  const { t } = useTranslation("admin");
  const s = getVoucherStatus(v);
  if (s === "active")   return <Badge className="bg-green-50 text-green-700 border-green-200 hover:bg-green-50">{t("vouchers.statusActive")}</Badge>;
  if (s === "expired")  return <Badge className="bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/10">{t("vouchers.statusExpired")}</Badge>;
  return <Badge variant="secondary">{t("vouchers.statusInactive")}</Badge>;
};

const TypeBadge = ({ type }: { type: VoucherType }) => {
  const { t } = useTranslation("admin");
  if (type === "PERCENTAGE")   return <Badge className="bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-50">{t("vouchers.typePercentage")}</Badge>;
  if (type === "FIXED_AMOUNT") return <Badge className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50">{t("vouchers.typeFixed")}</Badge>;
  return <Badge className="bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-50">{t("vouchers.typeFreeShipping")}</Badge>;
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

// ─── DateTime Picker Helper ───────────────────────────────────────────────────
// `value` là ISO UTC string. Picker hiển thị + nhận input theo giờ VN (GMT+7).
// Khi user đổi ngày HOẶC giờ, gọi onChange với ISO mới (giây = 0).

interface MiniDateTimePickerProps {
  value: string;
  onChange: (iso: string) => void;
  placeholder?: string;
  error?: string;
}
function MiniDateTimePicker({ value, onChange, placeholder, error }: MiniDateTimePickerProps) {
  const { t } = useTranslation("admin");
  const effectivePlaceholder = placeholder ?? t("vouchers.dialog.datePlaceholder");
  const [open, setOpen] = useState(false);

  // Tách ISO sang parts VN để dựng UI.
  const { date: vnDate, time: vnTime } = isoToVNFormParts(value);
  // Calendar component cần `Date` object — dựng từ vnDate ở UTC noon để tránh DST/boundary issue.
  // Calendar chỉ dùng cho việc CHỌN ngày, không quan tâm giờ trong Date object.
  const calendarSelected = vnDate ? new Date(`${vnDate}T12:00:00Z`) : undefined;

  const handleDateChange = (d: Date | undefined) => {
    if (!d) { onChange(""); setOpen(false); return; }
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const nextDate = `${yyyy}-${mm}-${dd}`;
    const nextTime = vnTime || "00:00";
    onChange(vnFormPartsToISO(nextDate, nextTime));
    setOpen(false);
  };

  const handleTimeChange = (newTime: string) => {
    if (!vnDate) return;
    onChange(vnFormPartsToISO(vnDate, newTime || "00:00"));
  };

  return (
    <div className="space-y-1.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !vnDate && "text-muted-foreground",
              error && "border-destructive",
            )}
          >
            <CalendarIcon size={14} className="mr-2 shrink-0" />
            {vnDate ? format(calendarSelected!, "dd/MM/yyyy") : effectivePlaceholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0 z-[200]" align="start">
          <Calendar
            mode="single"
            selected={calendarSelected}
            onSelect={handleDateChange}
            className="p-3 pointer-events-auto"
            initialFocus
          />
        </PopoverContent>
      </Popover>
      <div className={cn(
        "flex items-center gap-2 rounded-md border border-input bg-background px-3 h-10",
        !vnDate && "opacity-60",
        error && "border-destructive",
      )}>
        <Clock size={14} className="text-muted-foreground shrink-0" />
        <input
          type="time"
          value={vnTime}
          onChange={e => handleTimeChange(e.target.value)}
          disabled={!vnDate}
          className="bg-transparent text-sm outline-none flex-1 min-w-0 [&::-webkit-calendar-picker-indicator]:opacity-50"
        />
      </div>
      <p className="text-[11px] text-muted-foreground">Giờ Việt Nam (GMT+7)</p>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminVouchers() {
  const { t } = useTranslation("admin");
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
  const [errors, setErrors] = useState<FormErrors>({});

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
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (v: Voucher) => {
    setEditingVoucher(v);
    setErrors({});
    setForm({
      code: v.code,
      type: toFormType(v.type),
      value: String(v.value),
      maxDiscount: v.maxDiscount != null ? String(v.maxDiscount) : "",
      minOrderValue: v.minOrderValue != null ? String(v.minOrderValue) : "",
      validFrom: v.validFrom,
      validTo: v.validTo,
      usageLimit: v.usageLimit != null ? String(v.usageLimit) : "",
      isActive: v.isActive,
      isPublic: v.isPublic ?? false,
      description: "",
    });
    setDialogOpen(true);
  };

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const errs: FormErrors = {};

    if (!form.code.trim()) {
      errs.code = t("vouchers.dialog.errors.codeRequired");
    }

    if (form.type !== "free_shipping") {
      const val = parseFloat(form.value);
      if (!form.value.trim()) {
        errs.value = t("vouchers.dialog.errors.valueRequired");
      } else if (isNaN(val) || val <= 0) {
        errs.value = t("vouchers.dialog.errors.valuePositive");
      } else if (form.type === "percentage" && val > 100) {
        errs.value = t("vouchers.dialog.errors.percentMax");
      }
    }

    if (!form.validFrom) {
      errs.validFrom = t("vouchers.dialog.errors.startDateRequired");
    }
    if (!form.validTo) {
      errs.validTo = t("vouchers.dialog.errors.endDateRequired");
    } else if (form.validFrom) {
      const fromMs = new Date(form.validFrom).getTime();
      const toMs = new Date(form.validTo).getTime();
      if (Number.isFinite(fromMs) && Number.isFinite(toMs) && toMs <= fromMs) {
        errs.validTo = t("vouchers.dialog.errors.endDateInvalid");
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Clear field error on change ───────────────────────────────────────────
  const setF = <K extends keyof VoucherForm>(key: K, val: VoucherForm[K]) => {
    setForm(f => ({ ...f, [key]: val }));
    if (errors[key]) setErrors(e => { const next = { ...e }; delete next[key]; return next; });
  };

  // ── Save ──────────────────────────────────────────────────────────────────
  const saving = createVoucher.isPending || updateVoucher.isPending;

  const handleSave = () => {
    if (!validate()) return;

    const payload: Partial<Voucher> = {
      code: form.code.trim(),
      type: toApiType(form.type),
      value: form.type === "free_shipping" ? 0 : parseFloat(form.value),
      maxDiscount: form.maxDiscount.trim() ? parseFloat(form.maxDiscount) : null,
      minOrderValue: form.minOrderValue.trim() ? parseFloat(form.minOrderValue) : 0,
      usageLimit: form.usageLimit.trim() ? parseInt(form.usageLimit) : 0,
      validFrom: form.validFrom,
      validTo: form.validTo,
      isActive: form.isActive,
      isPublic: form.isPublic,
    };

    const handleApiError = (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "";
      if (msg.toLowerCase().includes("already exists")) {
        setErrors(e => ({ ...e, code: t("vouchers.dialog.errors.codeDuplicate") }));
      } else {
        toast.error(editingVoucher ? t("vouchers.toastUpdateFailed") : t("vouchers.toastCreateFailed"));
      }
    };

    if (editingVoucher) {
      updateVoucher.mutate(
        { id: editingVoucher.id, payload },
        {
          onSuccess: () => { toast.success(t("vouchers.toastUpdated")); setDialogOpen(false); },
          onError: handleApiError,
        },
      );
    } else {
      createVoucher.mutate(payload, {
        onSuccess: () => { toast.success(t("vouchers.toastCreated")); setDialogOpen(false); },
        onError: handleApiError,
      });
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteVoucher.mutate(deleteTarget.id, {
      onSuccess: () => { toast.success(t("vouchers.toastDeleted")); setDeleteTarget(null); },
      onError: () => { toast.error(t("vouchers.toastDeleteFailed")); setDeleteTarget(null); },
    });
  };

  // ── Copy code ─────────────────────────────────────────────────────────────
  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code).then(() => toast.success(t("vouchers.toastCopied", { code })));
  };

  return (
    <div className="p-6 space-y-6">
      {/* ── Header / Toolbar ── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("vouchers.heading")}</h1>
          <Badge variant="secondary" className="font-normal"> {pagination?.total ?? vouchers.length}</Badge>
        </div>
        <div className="relative w-60">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder={t("vouchers.searchPlaceholder")} className="pl-9" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <Select value={typeFilter} onValueChange={v => { setTypeFilter(v); setPage(1); }}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("vouchers.filterAllTypes")}</SelectItem>
            <SelectItem value="percentage">{t("vouchers.typePercentage")}</SelectItem>
            <SelectItem value="fixed">{t("vouchers.typeFixed")}</SelectItem>
            <SelectItem value="free_shipping">{t("vouchers.typeFreeShipping")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("vouchers.filterAllStatuses")}</SelectItem>
            <SelectItem value="active">{t("vouchers.statusActive")}</SelectItem>
            <SelectItem value="inactive">{t("vouchers.statusInactive")}</SelectItem>
            <SelectItem value="expired">{t("vouchers.statusExpired")}</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={openAdd} className="bg-[hsl(var(--brand))] hover:bg-[hsl(var(--brand)/0.85)] text-white border-0 gap-2">
          <Plus size={15} /> {t("vouchers.addButton")}
        </Button>
      </div>

      {/* ── Table ── */}
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead>{t("vouchers.colCode")}</TableHead>
              <TableHead>{t("vouchers.colType")}</TableHead>
              <TableHead>{t("vouchers.colDiscount")}</TableHead>
              <TableHead>{t("vouchers.colMinOrder")}</TableHead>
              <TableHead>{t("vouchers.colExpiry")}</TableHead>
              <TableHead className="text-right">{t("vouchers.colUsedCount")}</TableHead>
              <TableHead>{t("vouchers.colStatus")}</TableHead>
              <TableHead className="text-right w-12">{t("vouchers.colActions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableSkeleton />
            ) : paged.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-12">{t("vouchers.empty")}</TableCell></TableRow>
            ) : paged.map(v => (
              <TableRow key={v.id}>
                <TableCell>
                  <span className="font-mono font-bold text-foreground tracking-wide">{v.code}</span>
                </TableCell>
                <TableCell><TypeBadge type={v.type} /></TableCell>
                <TableCell className="font-medium">
                  {v.type === "PERCENTAGE" ? `${v.value}%${v.maxDiscount ? ` (${t("vouchers.maxUsage")} ${formatVND(v.maxDiscount)})` : ""}` :
                   v.type === "FIXED_AMOUNT" ? formatVND(v.value) : t("vouchers.free")}
                </TableCell>
                <TableCell className="text-muted-foreground">{formatVND(v.minOrderValue ?? 0)}</TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  <div>{formatVNDateTime(v.validFrom)}</div>
                  <div className="text-xs">{"\u2192"} {formatVNDateTime(v.validTo)}</div>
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
                      <DropdownMenuItem onClick={() => openEdit(v)} className="gap-2"><Edit2 size={14} /> {t("vouchers.actionEdit")}</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => copyCode(v.code)} className="gap-2"><Copy size={14} /> {t("vouchers.actionCopy")}</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => setDeleteTarget(v)} className="text-destructive gap-2"><Trash2 size={14} /> {t("vouchers.actionDelete")}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ── Pagination ── */}
      <AdminPagination
        page={page}
        totalPages={totalPages}
        totalCount={pagination?.total ?? filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      {/* ══════════════════════════════════════════════════
          ADD / EDIT DIALOG
      ══════════════════════════════════════════════════ */}
      <Dialog open={dialogOpen} onOpenChange={open => { setDialogOpen(open); if (!open) setErrors({}); }}>
        <DialogContent className="max-w-[560px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingVoucher ? t("vouchers.dialog.editTitle") : t("vouchers.dialog.addTitle")}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
            {/* Code + Generate */}
            <div className="space-y-1.5">
              <Label>{t("vouchers.dialog.codeLabel")} <span className="text-destructive">*</span></Label>
              <div className="flex gap-2">
                <div className="flex-1 space-y-1">
                  <Input
                    placeholder={t("vouchers.dialog.codePlaceholder")}
                    value={form.code}
                    onChange={e => setF("code", e.target.value.toUpperCase())}
                    className={cn("font-mono uppercase", errors.code && "border-destructive")}
                  />
                  {errors.code && <p className="text-xs text-destructive">{errors.code}</p>}
                </div>
                <Button variant="outline" type="button" className="shrink-0 gap-1.5" onClick={() => setF("code", generateCode())}>
                  <RefreshCw size={13} /> {t("vouchers.dialog.generateCode")}
                </Button>
              </div>
            </div>

            {/* Discount Type */}
            <div className="space-y-2">
              <Label>{t("vouchers.dialog.discountTypeLabel")}</Label>
              <RadioGroup
                value={form.type}
                onValueChange={v => { setF("type", v as FormType); setF("value", ""); }}
                className="flex flex-wrap gap-4"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="percentage" id="pct" />
                  <Label htmlFor="pct" className="font-normal cursor-pointer">{t("vouchers.typePercentage")}</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="fixed" id="fix" />
                  <Label htmlFor="fix" className="font-normal cursor-pointer">{t("vouchers.typeFixed")}</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="free_shipping" id="fs" />
                  <Label htmlFor="fs" className="font-normal cursor-pointer">{t("vouchers.typeFreeShipping")}</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Conditional discount fields */}
            {form.type === "percentage" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t("vouchers.dialog.percentLabel")} <span className="text-destructive">*</span></Label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={form.value}
                    onChange={e => setF("value", e.target.value.replace(/[^0-9.]/g, ""))}
                    placeholder={t("vouchers.dialog.percentPlaceholder")}
                    className={errors.value ? "border-destructive" : ""}
                  />
                  {errors.value && <p className="text-xs text-destructive">{errors.value}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label>{t("vouchers.dialog.maxDiscountLabel")} <span className="text-muted-foreground font-normal">{t("vouchers.dialog.optional")}</span></Label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={form.maxDiscount}
                    onChange={e => setF("maxDiscount", e.target.value.replace(/[^0-9]/g, ""))}
                    placeholder="VD: 200000"
                  />
                </div>
              </div>
            )}
            {form.type === "fixed" && (
              <div className="space-y-1.5">
                <Label>{t("vouchers.dialog.fixedLabel")} <span className="text-destructive">*</span></Label>
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={form.value}
                  onChange={e => setF("value", e.target.value.replace(/[^0-9]/g, ""))}
                  placeholder={t("vouchers.dialog.fixedPlaceholder")}
                  className={errors.value ? "border-destructive" : ""}
                />
                {errors.value && <p className="text-xs text-destructive">{errors.value}</p>}
              </div>
            )}

            {/* Min Order */}
            <div className="space-y-1.5">
              <Label>{t("vouchers.dialog.minOrderLabel")}</Label>
              <Input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={form.minOrderValue}
                onChange={e => setF("minOrderValue", e.target.value.replace(/[^0-9]/g, ""))}
                placeholder={t("vouchers.dialog.minOrderPlaceholder")}
              />
            </div>

            {/* Date range */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("vouchers.dialog.startDateLabel")} <span className="text-destructive">*</span></Label>
                <MiniDateTimePicker
                  value={form.validFrom}
                  onChange={v => setF("validFrom", v)}
                  error={errors.validFrom}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("vouchers.dialog.endDateLabel")} <span className="text-destructive">*</span></Label>
                <MiniDateTimePicker
                  value={form.validTo}
                  onChange={v => setF("validTo", v)}
                  placeholder={t("vouchers.dialog.datePlaceholder")}
                  error={errors.validTo}
                />
              </div>
            </div>

            {/* Usage limit */}
            <div className="space-y-1.5">
              <Label>{t("vouchers.dialog.maxUsageLabel")}</Label>
              <Input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={form.usageLimit}
                onChange={e => setF("usageLimit", e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="VD: 100"
              />
              <p className="text-xs text-muted-foreground">{t("vouchers.dialog.maxUsageHint")}</p>
            </div>

            {/* Status switch */}
            <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">{t("vouchers.dialog.statusLabel")}</p>
                <p className="text-xs text-muted-foreground">{form.isActive ? t("vouchers.dialog.activeDesc") : t("vouchers.dialog.inactiveDesc")}</p>
              </div>
              <Switch checked={form.isActive} onCheckedChange={v => setF("isActive", v)} />
            </div>

            {/* isPublic switch */}
            <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Hiển thị trên giao diện trang ưu đãi</p>
                <p className="text-xs text-muted-foreground">
                  {form.isPublic
                    ? "Khách hàng sẽ thấy mã này trên trang /uu-dai và homepage"
                    : "Mã ẩn — chỉ dùng được nếu khách biết code trực tiếp"}
                </p>
              </div>
              <Switch checked={form.isPublic} onCheckedChange={v => setF("isPublic", v)} />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label>{t("vouchers.dialog.notesLabel")} <span className="text-muted-foreground font-normal">{t("vouchers.dialog.optional")}</span></Label>
              <Textarea placeholder={t("vouchers.dialog.notesPlaceholder")} value={form.description ?? ""} onChange={e => setF("description", e.target.value)} rows={2} />
            </div>
          </div>

          <DialogFooter className="mt-2">
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>{t("vouchers.dialog.cancel")}</Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-[hsl(var(--brand))] hover:bg-[hsl(var(--brand)/0.85)] text-white border-0 gap-2"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : null}
              {saving ? t("vouchers.dialog.saving") : t("vouchers.dialog.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete AlertDialog ── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("vouchers.deleteDialogTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("vouchers.deleteDialogDesc")}
              {deleteTarget && <span className="block mt-1 font-mono font-semibold text-foreground">{deleteTarget.code}</span>}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("vouchers.deleteCancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {deleteVoucher.isPending ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
              {t("vouchers.deleteConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
