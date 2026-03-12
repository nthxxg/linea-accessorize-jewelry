import { useState } from "react";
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

import type { Supplier, CreateSupplierPayload } from "@/services/adminService";
import {
  useAdminSuppliers,
  useCreateSupplier,
  useUpdateSupplier,
  useDeleteSupplier,
} from "@/hooks/useAdminQueries";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const PAGE_SIZE = 10;

const EMPTY_FORM: CreateSupplierPayload & { isActive: boolean } = {
  name: "", contactPerson: "", phone: "", email: "", address: "", isActive: true,
};

// ─── Main component ───────────────────────────────────────────────────────────
export default function AdminSuppliers() {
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

  // Form state
  const [form, setForm] = useState<CreateSupplierPayload & { isActive: boolean }>(EMPTY_FORM);

  const saving = createMutation.isPending || updateMutation.isPending;

  // ── Helpers ───────────────────────────────────────────────────────────────
  const setField = (k: keyof typeof form, v: string | boolean) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setDialogMode("add");
  };

  const openEdit = (s: Supplier) => {
    setForm({
      name: s.name, contactPerson: s.contactPerson ?? "",
      phone: s.phone ?? "", email: s.email ?? "", address: s.address ?? "",
      isActive: s.isActive,
    });
    setEditTargetId(s.id);
    setDialogMode("edit");
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;

    const payload: CreateSupplierPayload = {
      name: form.name,
      contactPerson: form.contactPerson || undefined,
      email: form.email || undefined,
      phone: form.phone || undefined,
      address: form.address || undefined,
    };

    if (dialogMode === "add") {
      await createMutation.mutateAsync(payload);
    } else if (editTargetId) {
      await updateMutation.mutateAsync({
        id: editTargetId,
        payload: { ...payload, isActive: form.isActive } as Partial<CreateSupplierPayload>,
      });
    }

    setDialogMode(null);
    setViewingSupplier(null);
    setEditTargetId(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  const toggleStatus = (s: Supplier) => {
    updateMutation.mutate({
      id: s.id,
      payload: { isActive: !s.isActive } as Partial<CreateSupplierPayload>,
    });
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="p-6 space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold text-foreground">Nhà cung cấp</h1>
          <Badge variant="secondary">{totalItems}</Badge>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Tìm kiếm nhà cung cấp..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 w-[260px]"
            />
          </div>
          <Button onClick={openAdd} className="gap-2 bg-[#C9A96E] hover:bg-[#B8955A] text-white">
            <Plus className="h-4 w-4" /> Thêm nhà cung cấp
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Công ty</TableHead>
              <TableHead>Điện thoại</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Địa chỉ</TableHead>
              <TableHead className="text-center">Trạng thái</TableHead>
              <TableHead>Ngày tạo</TableHead>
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
                  Không tìm thấy nhà cung cấp nào.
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
                          <Eye className="mr-2 h-4 w-4" /> Xem chi tiết
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEdit(s)}>
                          <Pencil className="mr-2 h-4 w-4" /> Chỉnh sửa
                        </DropdownMenuItem>
                        {canDelete && (
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteTarget(s)}>
                            <Trash2 className="mr-2 h-4 w-4" /> Xóa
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
            Hiển thị {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalItems)} / {totalItems}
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
            <DialogTitle>{dialogMode === "add" ? "Thêm nhà cung cấp mới" : "Chỉnh sửa nhà cung cấp"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Company name */}
            <div className="space-y-1.5">
              <Label>Tên công ty <span className="text-destructive">*</span></Label>
              <Input value={form.name} onChange={(e) => setField("name", e.target.value)} placeholder="VD: Vàng Bạc Đá Quý PNJ" />
            </div>
            {/* Contact person */}
            <div className="space-y-1.5">
              <Label>Người liên hệ</Label>
              <Input value={form.contactPerson} onChange={(e) => setField("contactPerson", e.target.value)} placeholder="Họ và tên" />
            </div>
            {/* Phone + Email */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Điện thoại</Label>
                <Input value={form.phone} onChange={(e) => setField("phone", e.target.value)} placeholder="028 3xxx xxxx" />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} placeholder="contact@company.com" />
              </div>
            </div>
            {/* Address */}
            <div className="space-y-1.5">
              <Label>Địa chỉ</Label>
              <Textarea value={form.address} onChange={(e) => setField("address", e.target.value)} placeholder="Số nhà, đường, phường/xã..." rows={2} />
            </div>
            {/* Status */}
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Trạng thái</p>
                <p className="text-xs text-muted-foreground">{form.isActive ? "Đang hoạt động" : "Ngừng hoạt động"}</p>
              </div>
              <Switch checked={form.isActive} onCheckedChange={(v) => setField("isActive", v)} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => { setDialogMode(null); setViewingSupplier(null); setEditTargetId(null); }}>Hủy</Button>
            <Button disabled={saving || !form.name.trim()} onClick={handleSave} className="gap-2 bg-[#C9A96E] hover:bg-[#B8955A] text-white">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Lưu
            </Button>
          </DialogFooter>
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
                  {viewingSupplier.isActive ? "Hoạt động" : "Ngừng HĐ"}
                </Badge>
              </div>
            </DialogHeader>

            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4">
              {[
                { label: "Người liên hệ", value: viewingSupplier.contactPerson },
                { label: "Điện thoại", value: viewingSupplier.phone },
                { label: "Email", value: viewingSupplier.email },
                { label: "Ngày tạo", value: new Date(viewingSupplier.createdAt).toLocaleDateString("vi-VN") },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
                  <p className="text-sm text-foreground mt-0.5">{value || "—"}</p>
                </div>
              ))}
              {viewingSupplier.address && (
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Địa chỉ</p>
                  <p className="text-sm text-foreground mt-0.5">{viewingSupplier.address}</p>
                </div>
              )}
            </div>

            <DialogFooter className="mt-4">
              <Button
                variant="outline"
                className="border-[#C9A96E] text-[#C9A96E] hover:bg-[#C9A96E]/10"
                onClick={() => { openEdit(viewingSupplier); }}
              >
                <Pencil className="mr-2 h-4 w-4" /> Chỉnh sửa nhà cung cấp
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      {/* ── Delete AlertDialog ────────────────────────────────────────────── */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa nhà cung cấp?</AlertDialogTitle>
            <AlertDialogDescription>
              Nhà cung cấp <span className="font-semibold text-foreground">"{deleteTarget?.name}"</span> sẽ bị xóa vĩnh viễn.
              Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={handleDelete}>
              {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
