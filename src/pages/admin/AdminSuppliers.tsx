import { useState, useMemo } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

// ─── Types ───────────────────────────────────────────────────────────────────
interface Supplier {
  id: string;
  companyName: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  country?: string;
  taxId?: string;
  notes?: string;
  isActive: boolean;
  totalPurchases: number;
  grnCount: number;
}

interface SupplierGRN {
  grnNumber: string;
  date: string;
  items: number;
  total: number;
  status: "draft" | "confirmed";
}

interface SupplierWithGRNs extends Supplier {
  recentGrns: SupplierGRN[];
}

// ─── Mock data ────────────────────────────────────────────────────────────────
const MOCK_SUPPLIERS: SupplierWithGRNs[] = [
  {
    id: "sup-001", companyName: "Vàng Bạc Đá Quý Phú Nhuận", contactPerson: "Nguyễn Văn Tuấn",
    phone: "028 3999 1234", email: "contact@pnjvn.com", address: "170E Phan Đăng Lưu",
    city: "TP. Hồ Chí Minh", country: "Việt Nam", taxId: "0300174141", notes: "Đối tác lâu năm từ 2018.",
    isActive: true, totalPurchases: 820_000_000, grnCount: 42,
    recentGrns: [
      { grnNumber: "GRN-0241", date: "2026-02-28", items: 15, total: 48_000_000, status: "confirmed" },
      { grnNumber: "GRN-0228", date: "2026-02-10", items: 8, total: 22_500_000, status: "confirmed" },
      { grnNumber: "GRN-0215", date: "2026-01-25", items: 12, total: 35_000_000, status: "draft" },
    ],
  },
  {
    id: "sup-002", companyName: "Siam Gold Co., Ltd.", contactPerson: "Somchai Wattana",
    phone: "+66 2 888 5678", email: "export@siamgold.co.th", address: "88 Charoen Krung Rd",
    city: "Bangkok", country: "Thái Lan", taxId: "TH-0105549012345",
    notes: "Cung cấp nguyên liệu vàng 18K cao cấp.",
    isActive: true, totalPurchases: 1_250_000_000, grnCount: 61,
    recentGrns: [
      { grnNumber: "GRN-0240", date: "2026-02-25", items: 20, total: 65_000_000, status: "confirmed" },
      { grnNumber: "GRN-0230", date: "2026-02-08", items: 18, total: 58_000_000, status: "confirmed" },
      { grnNumber: "GRN-0220", date: "2026-01-20", items: 5, total: 18_000_000, status: "confirmed" },
      { grnNumber: "GRN-0210", date: "2026-01-05", items: 22, total: 74_000_000, status: "confirmed" },
    ],
  },
  {
    id: "sup-003", companyName: "Gioielli Milano S.r.l.", contactPerson: "Marco Ferretti",
    phone: "+39 02 4567 8901", email: "orders@gioiellimilano.it", address: "Via Montenapoleone 12",
    city: "Milano", country: "Ý", taxId: "IT04812830968",
    notes: "Thiết kế cao cấp từ Ý, giao hàng 6–8 tuần.",
    isActive: true, totalPurchases: 680_000_000, grnCount: 19,
    recentGrns: [
      { grnNumber: "GRN-0235", date: "2026-02-15", items: 6, total: 95_000_000, status: "confirmed" },
      { grnNumber: "GRN-0204", date: "2025-12-10", items: 4, total: 72_000_000, status: "confirmed" },
      { grnNumber: "GRN-0189", date: "2025-10-22", items: 3, total: 58_000_000, status: "draft" },
    ],
  },
  {
    id: "sup-004", companyName: "Mikimoto Pearl Japan", contactPerson: "Yuki Tanaka",
    phone: "+81 3 3535 4611", email: "export@mikimoto.co.jp", address: "4-5-5 Ginza, Chuo-ku",
    city: "Tokyo", country: "Nhật Bản", taxId: "JP-7010001084750",
    notes: "Ngọc trai Akoya chất lượng cao nhất.",
    isActive: true, totalPurchases: 940_000_000, grnCount: 28,
    recentGrns: [
      { grnNumber: "GRN-0238", date: "2026-02-20", items: 10, total: 120_000_000, status: "confirmed" },
      { grnNumber: "GRN-0222", date: "2026-01-28", items: 8, total: 98_000_000, status: "confirmed" },
      { grnNumber: "GRN-0208", date: "2026-01-10", items: 5, total: 65_000_000, status: "confirmed" },
      { grnNumber: "GRN-0195", date: "2025-12-05", items: 7, total: 88_000_000, status: "draft" },
      { grnNumber: "GRN-0180", date: "2025-11-15", items: 6, total: 75_000_000, status: "confirmed" },
    ],
  },
  {
    id: "sup-005", companyName: "Cartier Paris Export", contactPerson: "Isabelle Dubois",
    phone: "+33 1 5523 5000", email: "wholesale@cartier.fr", address: "13 Rue de la Paix",
    city: "Paris", country: "Pháp", taxId: "FR32542065479",
    notes: "Hợp đồng phân phối hạn chế.",
    isActive: false, totalPurchases: 320_000_000, grnCount: 8,
    recentGrns: [
      { grnNumber: "GRN-0175", date: "2025-09-30", items: 3, total: 150_000_000, status: "confirmed" },
      { grnNumber: "GRN-0140", date: "2025-06-15", items: 2, total: 105_000_000, status: "confirmed" },
    ],
  },
  {
    id: "sup-006", companyName: "Gemstone Trade Co.", contactPerson: "Trần Minh Đức",
    phone: "024 3928 1120", email: "duc.tran@gemstonevn.com", address: "45 Hai Bà Trưng",
    city: "Hà Nội", country: "Việt Nam", taxId: "0100233488",
    notes: "Cung cấp đá quý: hồng ngọc, sapphire, ngọc lục bảo.",
    isActive: true, totalPurchases: 560_000_000, grnCount: 33,
    recentGrns: [
      { grnNumber: "GRN-0242", date: "2026-03-01", items: 25, total: 42_000_000, status: "draft" },
      { grnNumber: "GRN-0229", date: "2026-02-12", items: 18, total: 31_000_000, status: "confirmed" },
      { grnNumber: "GRN-0216", date: "2026-01-22", items: 20, total: 36_000_000, status: "confirmed" },
    ],
  },
  {
    id: "sup-007", companyName: "Silver Craft Myanmar", contactPerson: "Htun Aung",
    phone: "+95 1 229 1088", email: "contact@silvercraft.mm", address: "No.32 Bogyoke Aung San Rd",
    city: "Yangon", country: "Myanmar",
    notes: "Bạc nguyên chất 925, giá cạnh tranh.",
    isActive: true, totalPurchases: 215_000_000, grnCount: 17,
    recentGrns: [
      { grnNumber: "GRN-0237", date: "2026-02-18", items: 30, total: 18_000_000, status: "confirmed" },
      { grnNumber: "GRN-0219", date: "2026-01-16", items: 22, total: 14_500_000, status: "confirmed" },
      { grnNumber: "GRN-0202", date: "2025-12-20", items: 28, total: 16_000_000, status: "confirmed" },
    ],
  },
  {
    id: "sup-008", companyName: "Diamond House Singapore", contactPerson: "Lee Wei Ming",
    phone: "+65 6732 4455", email: "trade@diamondhouse.sg", address: "333 Orchard Road #05-01",
    city: "Singapore", country: "Singapore", taxId: "SG-201234567K",
    notes: "Kim cương GIA certified, VVS1 trở lên.",
    isActive: false, totalPurchases: 1_850_000_000, grnCount: 14,
    recentGrns: [
      { grnNumber: "GRN-0198", date: "2025-11-30", items: 2, total: 380_000_000, status: "confirmed" },
      { grnNumber: "GRN-0172", date: "2025-09-10", items: 1, total: 290_000_000, status: "confirmed" },
    ],
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const vnd = (n: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);

const PAGE_SIZE = 10;

const EMPTY_FORM: Omit<Supplier, "id" | "totalPurchases" | "grnCount"> = {
  companyName: "", contactPerson: "", phone: "", email: "",
  address: "", city: "", country: "", taxId: "", notes: "", isActive: true,
};

// ─── Main component ───────────────────────────────────────────────────────────
export default function AdminSuppliers() {
  const [suppliers, setSuppliers] = useState<SupplierWithGRNs[]>(MOCK_SUPPLIERS);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Dialogs
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [viewingSupplier, setViewingSupplier] = useState<SupplierWithGRNs | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SupplierWithGRNs | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [form, setForm] = useState<Omit<Supplier, "id" | "totalPurchases" | "grnCount">>(EMPTY_FORM);

  // ── Filters ──────────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return suppliers.filter(
      (s) =>
        s.companyName.toLowerCase().includes(q) ||
        (s.contactPerson ?? "").toLowerCase().includes(q) ||
        (s.email ?? "").toLowerCase().includes(q) ||
        (s.city ?? "").toLowerCase().includes(q) ||
        (s.country ?? "").toLowerCase().includes(q),
    );
  }, [suppliers, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const setField = (k: keyof typeof form, v: string | boolean) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setDialogMode("add");
  };

  const openEdit = (s: SupplierWithGRNs) => {
    setForm({
      companyName: s.companyName, contactPerson: s.contactPerson ?? "",
      phone: s.phone ?? "", email: s.email ?? "", address: s.address ?? "",
      city: s.city ?? "", country: s.country ?? "", taxId: s.taxId ?? "",
      notes: s.notes ?? "", isActive: s.isActive,
    });
    setDialogMode("edit");
    // store which supplier we're editing via viewingSupplier reference trick
    setViewingSupplier(s);
  };

  const handleSave = async () => {
    if (!form.companyName.trim()) return;
    setSaving(true);
    await new Promise((r) => setTimeout(r, 600));

    if (dialogMode === "add") {
      const newS: SupplierWithGRNs = {
        ...form,
        id: `sup-${Date.now()}`,
        totalPurchases: 0,
        grnCount: 0,
        recentGrns: [],
      };
      setSuppliers((prev) => [newS, ...prev]);
    } else {
      setSuppliers((prev) =>
        prev.map((s) =>
          s.id === viewingSupplier?.id ? { ...s, ...form } : s,
        ),
      );
    }

    setSaving(false);
    setDialogMode(null);
    setViewingSupplier(null);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    setSuppliers((prev) => prev.filter((s) => s.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const toggleStatus = (id: string) => {
    setSuppliers((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s)),
    );
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="p-6 space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold text-foreground">Nhà cung cấp</h1>
          <Badge variant="secondary">{suppliers.length}</Badge>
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
              <TableHead>Địa điểm</TableHead>
              <TableHead className="text-right">Tổng mua hàng</TableHead>
              <TableHead className="text-center">GRN</TableHead>
              <TableHead className="text-center">Trạng thái</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {paged.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                  Không tìm thấy nhà cung cấp nào.
                </TableCell>
              </TableRow>
            )}
            {paged.map((s) => (
              <TableRow key={s.id}>
                {/* Company + contact */}
                <TableCell>
                  <p className="font-semibold text-sm text-foreground">{s.companyName}</p>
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
                {/* City/Country */}
                <TableCell className="text-sm text-muted-foreground">
                  {[s.city, s.country].filter(Boolean).join(", ") || "—"}
                </TableCell>
                {/* Total purchases */}
                <TableCell className="text-right text-sm font-medium">{vnd(s.totalPurchases)}</TableCell>
                {/* GRN count */}
                <TableCell className="text-center">
                  <Badge variant="outline" className="font-mono">{s.grnCount}</Badge>
                </TableCell>
                {/* Status switch */}
                <TableCell className="text-center">
                  <Switch checked={s.isActive} onCheckedChange={() => toggleStatus(s.id)} />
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
                      <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteTarget(s)}>
                        <Trash2 className="mr-2 h-4 w-4" /> Xóa
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Hiển thị {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} / {filtered.length}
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
      <Dialog open={dialogMode !== null} onOpenChange={(o) => { if (!o) { setDialogMode(null); setViewingSupplier(null); } }}>
        <DialogContent className="max-w-[560px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dialogMode === "add" ? "Thêm nhà cung cấp mới" : "Chỉnh sửa nhà cung cấp"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Company name */}
            <div className="space-y-1.5">
              <Label>Tên công ty <span className="text-destructive">*</span></Label>
              <Input value={form.companyName} onChange={(e) => setField("companyName", e.target.value)} placeholder="VD: Vàng Bạc Đá Quý PNJ" />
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
            {/* City + Country */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Thành phố</Label>
                <Input value={form.city} onChange={(e) => setField("city", e.target.value)} placeholder="TP. Hồ Chí Minh" />
              </div>
              <div className="space-y-1.5">
                <Label>Quốc gia</Label>
                <Input value={form.country} onChange={(e) => setField("country", e.target.value)} placeholder="Việt Nam" />
              </div>
            </div>
            {/* Tax ID */}
            <div className="space-y-1.5">
              <Label>Mã số thuế <span className="text-muted-foreground text-xs">(tùy chọn)</span></Label>
              <Input value={form.taxId} onChange={(e) => setField("taxId", e.target.value)} placeholder="0300174141" />
            </div>
            {/* Notes */}
            <div className="space-y-1.5">
              <Label>Ghi chú <span className="text-muted-foreground text-xs">(tùy chọn)</span></Label>
              <Textarea value={form.notes} onChange={(e) => setField("notes", e.target.value)} placeholder="Thông tin thêm về nhà cung cấp..." rows={2} />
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
            <Button variant="ghost" onClick={() => { setDialogMode(null); setViewingSupplier(null); }}>Hủy</Button>
            <Button disabled={saving || !form.companyName.trim()} onClick={handleSave} className="gap-2 bg-[#C9A96E] hover:bg-[#B8955A] text-white">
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
                  <DialogTitle className="text-xl">{viewingSupplier.companyName}</DialogTitle>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {[viewingSupplier.city, viewingSupplier.country].filter(Boolean).join(", ")}
                  </p>
                </div>
                <Badge className={cn("shrink-0", viewingSupplier.isActive ? "bg-green-100 text-green-700 border-green-200" : "bg-muted text-muted-foreground")}>
                  {viewingSupplier.isActive ? "Hoạt động" : "Ngừng HĐ"}
                </Badge>
              </div>
            </DialogHeader>

            <Tabs defaultValue="info" className="mt-2">
              <TabsList>
                <TabsTrigger value="info">Thông tin</TabsTrigger>
                <TabsTrigger value="transactions">Lịch sử giao dịch</TabsTrigger>
              </TabsList>

              {/* Info tab */}
              <TabsContent value="info" className="mt-4">
                <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                  {[
                    { label: "Người liên hệ", value: viewingSupplier.contactPerson },
                    { label: "Điện thoại", value: viewingSupplier.phone },
                    { label: "Email", value: viewingSupplier.email },
                    { label: "Mã số thuế", value: viewingSupplier.taxId },
                    { label: "Thành phố", value: viewingSupplier.city },
                    { label: "Quốc gia", value: viewingSupplier.country },
                    { label: "Tổng mua hàng", value: vnd(viewingSupplier.totalPurchases) },
                    { label: "Số phiếu GRN", value: String(viewingSupplier.grnCount) },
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
                  {viewingSupplier.notes && (
                    <div className="col-span-2">
                      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Ghi chú</p>
                      <p className="text-sm text-foreground mt-0.5">{viewingSupplier.notes}</p>
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* Transaction History tab */}
              <TabsContent value="transactions" className="mt-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>GRN #</TableHead>
                      <TableHead>Ngày</TableHead>
                      <TableHead className="text-right">Mặt hàng</TableHead>
                      <TableHead className="text-right">Tổng tiền</TableHead>
                      <TableHead className="text-center">Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewingSupplier.recentGrns.map((g) => (
                      <TableRow key={g.grnNumber}>
                        <TableCell className="font-mono text-sm font-semibold">{g.grnNumber}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{g.date}</TableCell>
                        <TableCell className="text-right">{g.items}</TableCell>
                        <TableCell className="text-right text-sm">{vnd(g.total)}</TableCell>
                        <TableCell className="text-center">
                          <Badge className={cn("text-xs", g.status === "confirmed" ? "bg-green-100 text-green-700 border-green-200" : "bg-amber-100 text-amber-700 border-amber-200")}>
                            {g.status === "confirmed" ? "Đã xác nhận" : "Nháp"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TabsContent>
            </Tabs>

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
              Nhà cung cấp <span className="font-semibold text-foreground">"{deleteTarget?.companyName}"</span> có{" "}
              <span className="font-semibold text-foreground">{deleteTarget?.grnCount} phiếu GRN</span> liên kết.
              Xóa nhà cung cấp sẽ không xóa các phiếu GRN này.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={handleDelete}>
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
