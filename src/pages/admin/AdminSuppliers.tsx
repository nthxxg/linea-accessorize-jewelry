import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { usePermission } from "@/hooks/usePermission";
import {
  Search, Plus, MoreHorizontal, Eye, Pencil, Trash2,
  ChevronLeft, ChevronRight, Loader2,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { supplierFormSchema, type SupplierFormData } from "@/validations/adminSchemas";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

import { toast } from "sonner";
import { getErrorMessage } from "@/services/apiClient";
import type { Supplier, CreateSupplierPayload } from "@/services/adminService";
import {
  useAdminSuppliers,
  useCreateSupplier,
  useUpdateSupplier,
  useDeleteSupplier,
} from "@/hooks/useAdminQueries";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const PAGE_SIZE = 10;

// ─── Main component ───────────────────────────────────────────────────────────
export default function AdminSuppliers() {
  const { t } = useTranslation("admin");
  const { can } = usePermission();
  const canDelete = can("supplier:delete");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // API hooks
  const { data: suppliersResponse, isLoading } = useAdminSuppliers({
    page,
    limit: PAGE_SIZE,
    search: search || undefined,
  });
  const createMutation = useCreateSupplier();
  const updateMutation = useUpdateSupplier();
  const deleteMutation = useDeleteSupplier();

  const suppliers = suppliersResponse?.data ?? [];
  const pagination = suppliersResponse?.pagination;
  const totalItems = pagination?.total ?? 0;
  const totalPages = pagination?.totalPages ?? 1;

  // Dialogs
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [viewingSupplier, setViewingSupplier] = useState<Supplier | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [editTargetId, setEditTargetId] = useState<string | null>(null);

  const saving = createMutation.isPending || updateMutation.isPending;

  const form = useForm<SupplierFormData>({
    resolver: zodResolver(supplierFormSchema),
    defaultValues: {
      name: "", contactPerson: "", phone: "", email: "", address: "",
      taxCode: "", paymentTerms: "", isActive: true,
    },
  });

  // ── Helpers ───────────────────────────────────────────────────────────────
  const openAdd = () => {
    form.reset({
      name: "", contactPerson: "", phone: "", email: "", address: "",
      taxCode: "", paymentTerms: "", isActive: true,
    });
    setDialogMode("add");
  };

  const openEdit = (s: Supplier) => {
    form.reset({
      name: s.name, contactPerson: s.contactPerson ?? "",
      phone: s.phone ?? "", email: s.email ?? "", address: s.address ?? "",
      taxCode: s.taxCode ?? "", paymentTerms: s.paymentTerms ?? "",
      isActive: s.isActive,
    });
    setEditTargetId(s.id);
    setDialogMode("edit");
  };

  const onValid = async (data: SupplierFormData) => {
    const payload: CreateSupplierPayload = {
      name: data.name,
      contactPerson: data.contactPerson || undefined,
      email: data.email || undefined,
      phone: data.phone || undefined,
      address: data.address || undefined,
      taxCode: data.taxCode || undefined,
      paymentTerms: data.paymentTerms || undefined,
    };

    try {
      if (dialogMode === "add") {
        await createMutation.mutateAsync(payload);
        toast.success(t("suppliers.toastCreated"));
      } else if (editTargetId) {
        await updateMutation.mutateAsync({
          id: editTargetId,
          payload: { ...payload, isActive: data.isActive } as Partial<CreateSupplierPayload>,
        });
        toast.success(t("suppliers.toastUpdated"));
      }
      setDialogMode(null);
      setViewingSupplier(null);
      setEditTargetId(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      toast.success(t("suppliers.toastDeleted"));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const toggleStatus = (s: Supplier) => {
    updateMutation.mutate(
      { id: s.id, payload: { isActive: !s.isActive } as Partial<CreateSupplierPayload> },
      {
        onSuccess: () => toast.success(t("suppliers.toastUpdated")),
        onError: (error) => toast.error(getErrorMessage(error)),
      },
    );
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="p-6 space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold text-foreground">{t("suppliers.heading")}</h1>
          <Badge variant="secondary">{totalItems}</Badge>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("suppliers.searchPlaceholder")}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 w-[260px]"
            />
          </div>
          <Button onClick={openAdd} className="gap-2">
            <Plus className="h-4 w-4" /> {t("suppliers.addButton")}
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("suppliers.colCompany")}</TableHead>
              <TableHead>{t("suppliers.colPhone")}</TableHead>
              <TableHead>{t("suppliers.colEmail")}</TableHead>
              <TableHead>{t("suppliers.colAddress")}</TableHead>
              <TableHead className="text-center">{t("suppliers.colStatus")}</TableHead>
              <TableHead>{t("suppliers.colCreatedDate")}</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell>
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-24 mt-1.5" />
                  </TableCell>
                  <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-36" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell className="text-center"><Skeleton className="h-5 w-10 mx-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                </TableRow>
              ))
            ) : suppliers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                  {t("suppliers.empty")}
                </TableCell>
              </TableRow>
            ) : (
              suppliers.map((s) => (
                <TableRow key={s.id}>
                  {/* Company + contact */}
                  <TableCell>
                    <p className="font-semibold text-sm text-foreground">{s.name}</p>
                    {s.contactPerson && <p className="text-xs text-muted-foreground mt-0.5">{s.contactPerson}</p>}
                  </TableCell>
                  {/* Phone */}
                  <TableCell className="text-sm text-muted-foreground">
                    {s.phone || <span className="text-muted-foreground/40">—</span>}
                  </TableCell>
                  {/* Email */}
                  <TableCell className="text-sm text-muted-foreground max-w-[160px] truncate">
                    {s.email || <span className="text-muted-foreground/40">—</span>}
                  </TableCell>
                  {/* Address */}
                  <TableCell className="text-sm text-muted-foreground">
                    {s.address || "—"}
                  </TableCell>
                  {/* Status switch */}
                  <TableCell className="text-center">
                    <Switch checked={s.isActive} onCheckedChange={() => toggleStatus(s)} />
                  </TableCell>
                  {/* Created at */}
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(s.createdAt).toLocaleDateString("vi-VN")}
                  </TableCell>
                  {/* Actions */}
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setViewingSupplier(s)}>
                          <Eye className="mr-2 h-4 w-4" /> {t("suppliers.actionView")}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEdit(s)}>
                          <Pencil className="mr-2 h-4 w-4" /> {t("suppliers.actionEdit")}
                        </DropdownMenuItem>
                        {canDelete && (
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteTarget(s)}>
                            <Trash2 className="mr-2 h-4 w-4" /> {t("suppliers.actionDelete")}
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {t("suppliers.pagination", { start: (page - 1) * PAGE_SIZE + 1, end: Math.min(page * PAGE_SIZE, totalItems), total: totalItems })}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground">{page} / {totalPages}</span>
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ── Add / Edit Dialog ─────────────────────────────────────────────── */}
      <Dialog open={dialogMode !== null} onOpenChange={(o) => { if (!o) { setDialogMode(null); setViewingSupplier(null); setEditTargetId(null); } }}>
        <DialogContent className="max-w-[560px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dialogMode === "add" ? t("suppliers.dialog.addTitle") : t("suppliers.dialog.editTitle")}</DialogTitle>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onValid)} className="space-y-4 py-2">
            {/* Company name */}
            <div className="space-y-1.5">
              <Label>{t("suppliers.dialog.companyLabel")} <span className="text-destructive">*</span></Label>
              <Input
                {...form.register("name")}
                placeholder="VD: Công ty Đá Quý ABC"
                className={form.formState.errors.name ? "border-destructive" : ""}
              />
              {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
            </div>
            {/* Contact person */}
            <div className="space-y-1.5">
              <Label>{t("suppliers.dialog.contactLabel")} <span className="text-destructive">*</span></Label>
              <Input {...form.register("contactPerson")} placeholder={t("suppliers.dialog.contactPlaceholder")} className={form.formState.errors.contactPerson ? "border-destructive" : ""} />
              {form.formState.errors.contactPerson && <p className="text-xs text-destructive">{form.formState.errors.contactPerson.message}</p>}
            </div>
            {/* Phone + Email */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("suppliers.dialog.phoneLabel")} <span className="text-destructive">*</span></Label>
                <Input {...form.register("phone")} placeholder={t("suppliers.dialog.phonePlaceholder")} className={form.formState.errors.phone ? "border-destructive" : ""} />
                {form.formState.errors.phone && <p className="text-xs text-destructive">{form.formState.errors.phone.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>{t("suppliers.dialog.emailLabel")} <span className="text-destructive">*</span></Label>
                <Input
                  type="email"
                  {...form.register("email")}
                  placeholder={t("suppliers.dialog.emailPlaceholder")}
                  className={form.formState.errors.email ? "border-destructive" : ""}
                />
                {form.formState.errors.email && <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>}
              </div>
            </div>
            {/* Address */}
            <div className="space-y-1.5">
              <Label>{t("suppliers.dialog.addressLabel")} <span className="text-destructive">*</span></Label>
              <Textarea {...form.register("address")} placeholder={t("suppliers.dialog.addressPlaceholder")} rows={2} className={form.formState.errors.address ? "border-destructive" : ""} />
              {form.formState.errors.address && <p className="text-xs text-destructive">{form.formState.errors.address.message}</p>}
            </div>
            {/* Tax Code + Payment Terms */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("suppliers.dialog.taxCodeLabel")}</Label>
                <Input {...form.register("taxCode")} placeholder={t("suppliers.dialog.taxCodePlaceholder")} className={form.formState.errors.taxCode ? "border-destructive" : ""} />
                {form.formState.errors.taxCode && <p className="text-xs text-destructive">{form.formState.errors.taxCode.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>{t("suppliers.dialog.paymentTermsLabel")}</Label>
                <Input {...form.register("paymentTerms")} placeholder={t("suppliers.dialog.paymentTermsPlaceholder")} className={form.formState.errors.paymentTerms ? "border-destructive" : ""} />
                {form.formState.errors.paymentTerms && <p className="text-xs text-destructive">{form.formState.errors.paymentTerms.message}</p>}
              </div>
            </div>
            {/* Status */}
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">{t("suppliers.dialog.statusLabel")}</p>
                <p className="text-xs text-muted-foreground">{form.watch("isActive") ? t("suppliers.dialog.statusActive") : t("suppliers.dialog.statusInactive")}</p>
              </div>
              <Switch checked={form.watch("isActive")} onCheckedChange={(v) => form.setValue("isActive", v)} />
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => { setDialogMode(null); setViewingSupplier(null); setEditTargetId(null); }}>{t("suppliers.dialog.cancel")}</Button>
              <Button type="submit" disabled={saving} className="gap-2">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? t("suppliers.dialog.saving") : t("suppliers.dialog.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Supplier Detail Dialog ────────────────────────────────────────── */}
      <Dialog
        open={viewingSupplier !== null && dialogMode === null}
        onOpenChange={(o) => { if (!o) setViewingSupplier(null); }}
      >
        {viewingSupplier && (
          <DialogContent className="max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <DialogTitle className="text-xl">{viewingSupplier.name}</DialogTitle>
                  {viewingSupplier.address && (
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {viewingSupplier.address}
                    </p>
                  )}
                </div>
                <Badge className={cn("shrink-0", viewingSupplier.isActive ? "bg-green-100 text-green-700 border-green-200" : "bg-muted text-muted-foreground")}>
                  {viewingSupplier.isActive ? t("suppliers.dialog.statusActive") : t("suppliers.dialog.statusInactive")}
                </Badge>
              </div>
            </DialogHeader>

            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4">
              {[
                { label: t("suppliers.dialog.detailContact"), value: viewingSupplier.contactPerson },
                { label: t("suppliers.dialog.detailPhone"), value: viewingSupplier.phone },
                { label: t("suppliers.dialog.detailEmail"), value: viewingSupplier.email },
                { label: t("suppliers.dialog.detailTaxCode"), value: viewingSupplier.taxCode },
                { label: t("suppliers.dialog.detailPaymentTerms"), value: viewingSupplier.paymentTerms },
                { label: t("suppliers.dialog.detailCreatedDate"), value: new Date(viewingSupplier.createdAt).toLocaleDateString("vi-VN") },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
                  <p className="text-sm text-foreground mt-0.5">{value || "—"}</p>
                </div>
              ))}
              {viewingSupplier.address && (
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{t("suppliers.dialog.detailAddress")}</p>
                  <p className="text-sm text-foreground mt-0.5">{viewingSupplier.address}</p>
                </div>
              )}
            </div>

            <DialogFooter className="mt-4">
              <Button
                variant="outline"
                className=""
                onClick={() => { openEdit(viewingSupplier); }}
              >
                <Pencil className="mr-2 h-4 w-4" /> {t("suppliers.dialog.editButton")}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      {/* ── Delete AlertDialog ────────────────────────────────────────────── */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("suppliers.deleteDialogTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("suppliers.deleteDialogDesc", { name: deleteTarget?.name ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("suppliers.deleteCancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={handleDelete}>
              {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("suppliers.deleteConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
