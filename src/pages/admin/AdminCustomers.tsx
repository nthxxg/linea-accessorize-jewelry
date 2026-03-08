import { useState, useMemo } from "react";
import { Search, Download, Lock, LockOpen, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// ─── Types ────────────────────────────────────────────────────────────────────
interface CustomerAddress { fullAddress: string; isDefault: boolean; }
interface CustomerOrder { orderNumber: string; date: string; total: number; status: string; }
interface CustomerReview { productName: string; rating: number; comment: string; date: string; }
interface Customer {
  id: string; fullName: string; email: string; phone?: string;
  avatarUrl?: string; status: "active" | "locked";
  registeredAt: string; lastLoginAt?: string;
  totalOrders: number; totalSpent: number;
  addresses: CustomerAddress[];
  recentOrders: CustomerOrder[];
  reviews: CustomerReview[];
}

// ─── Mock Data ────────────────────────────────────────────────────────────────
const MOCK_CUSTOMERS: Customer[] = [
  {
    id: "1", fullName: "Nguyễn Thị Lan", email: "lan.nguyen@email.com", phone: "0912 345 678",
    status: "active", registeredAt: "2024-01-15", lastLoginAt: "2025-03-05",
    totalOrders: 12, totalSpent: 8400000,
    addresses: [
      { fullAddress: "123 Lê Lợi, Quận 1, TP.HCM", isDefault: true },
      { fullAddress: "456 Nguyễn Huệ, Quận 1, TP.HCM", isDefault: false },
    ],
    recentOrders: [
      { orderNumber: "ORD-2025-001", date: "2025-03-01", total: 1200000, status: "delivered" },
      { orderNumber: "ORD-2025-002", date: "2025-02-14", total: 850000, status: "delivered" },
      { orderNumber: "ORD-2024-098", date: "2024-12-25", total: 2100000, status: "delivered" },
    ],
    reviews: [
      { productName: "Arcus Bracelet", rating: 5, comment: "Vòng tay rất đẹp, chất lượng tốt!", date: "2025-03-02" },
      { productName: "Eclipse Ring", rating: 4, comment: "Mẫu nhẫn tinh tế, giao hàng nhanh.", date: "2025-02-15" },
    ],
  },
  {
    id: "2", fullName: "Trần Minh Châu", email: "chau.tran@email.com", phone: "0987 654 321",
    status: "active", registeredAt: "2023-08-22", lastLoginAt: "2025-03-06",
    totalOrders: 27, totalSpent: 24500000,
    addresses: [
      { fullAddress: "789 Trần Hưng Đạo, Quận 5, TP.HCM", isDefault: true },
    ],
    recentOrders: [
      { orderNumber: "ORD-2025-010", date: "2025-03-04", total: 3200000, status: "shipping" },
      { orderNumber: "ORD-2025-008", date: "2025-02-20", total: 1800000, status: "delivered" },
    ],
    reviews: [
      { productName: "Lintel Necklace", rating: 5, comment: "Thiết kế tuyệt vời, đúng như mô tả.", date: "2025-02-21" },
    ],
  },
  {
    id: "3", fullName: "Phạm Hồng Nhung", email: "nhung.pham@gmail.com",
    status: "locked", registeredAt: "2024-03-10", lastLoginAt: "2024-11-30",
    totalOrders: 3, totalSpent: 1200000,
    addresses: [],
    recentOrders: [
      { orderNumber: "ORD-2024-045", date: "2024-11-15", total: 450000, status: "cancelled" },
    ],
    reviews: [],
  },
  {
    id: "4", fullName: "Lê Thị Mai Anh", email: "maianh.le@email.com", phone: "0909 111 222",
    status: "active", registeredAt: "2024-06-01", lastLoginAt: "2025-03-07",
    totalOrders: 8, totalSpent: 5600000,
    addresses: [
      { fullAddress: "12 Hoàng Diệu, Quận 4, TP.HCM", isDefault: true },
    ],
    recentOrders: [
      { orderNumber: "ORD-2025-015", date: "2025-03-06", total: 980000, status: "confirmed" },
      { orderNumber: "ORD-2025-009", date: "2025-02-22", total: 1450000, status: "delivered" },
    ],
    reviews: [
      { productName: "Span Bracelet", rating: 5, comment: "Mua làm quà tặng, người nhận rất thích.", date: "2025-02-23" },
      { productName: "Halo Ring", rating: 4, comment: "Nhẫn đẹp nhưng size hơi nhỏ.", date: "2025-02-10" },
    ],
  },
  {
    id: "5", fullName: "Võ Thu Hương", email: "huong.vo@email.com", phone: "0938 777 999",
    status: "active", registeredAt: "2022-12-01", lastLoginAt: "2025-03-01",
    totalOrders: 45, totalSpent: 67200000,
    addresses: [
      { fullAddress: "55 Đinh Tiên Hoàng, Quận Bình Thạnh, TP.HCM", isDefault: true },
      { fullAddress: "101 Phan Văn Trị, Quận Bình Thạnh, TP.HCM", isDefault: false },
    ],
    recentOrders: [
      { orderNumber: "ORD-2025-018", date: "2025-03-05", total: 5800000, status: "pending" },
      { orderNumber: "ORD-2025-012", date: "2025-02-28", total: 3200000, status: "delivered" },
      { orderNumber: "ORD-2025-007", date: "2025-02-15", total: 2400000, status: "delivered" },
    ],
    reviews: [
      { productName: "Pantheon Necklace", rating: 5, comment: "Dây chuyền cực kỳ sang trọng và tinh tế.", date: "2025-03-01" },
    ],
  },
  {
    id: "6", fullName: "Đỗ Quỳnh Trang", email: "trang.do@gmail.com",
    status: "locked", registeredAt: "2024-05-20", lastLoginAt: "2024-09-12",
    totalOrders: 1, totalSpent: 350000,
    addresses: [
      { fullAddress: "88 Ngô Gia Tự, Quận 10, TP.HCM", isDefault: true },
    ],
    recentOrders: [
      { orderNumber: "ORD-2024-033", date: "2024-09-10", total: 350000, status: "delivered" },
    ],
    reviews: [],
  },
  {
    id: "7", fullName: "Hoàng Bích Ngọc", email: "ngoc.hoang@email.com", phone: "0971 222 333",
    status: "active", registeredAt: "2023-04-18", lastLoginAt: "2025-02-28",
    totalOrders: 16, totalSpent: 11800000,
    addresses: [
      { fullAddress: "200 Lý Thường Kiệt, Quận 10, TP.HCM", isDefault: true },
    ],
    recentOrders: [
      { orderNumber: "ORD-2025-005", date: "2025-02-10", total: 1680000, status: "delivered" },
      { orderNumber: "ORD-2025-003", date: "2025-01-25", total: 920000, status: "delivered" },
    ],
    reviews: [
      { productName: "Oblique Earrings", rating: 5, comment: "Đôi hoa tai rất tinh tế và sang trọng.", date: "2025-02-11" },
      { productName: "Circular Bracelet", rating: 3, comment: "Sản phẩm ổn nhưng ảnh đẹp hơn thực tế.", date: "2025-01-26" },
    ],
  },
  {
    id: "8", fullName: "Bùi Khánh Linh", email: "linh.bui@email.com", phone: "0945 888 000",
    status: "active", registeredAt: "2024-09-30", lastLoginAt: "2025-03-03",
    totalOrders: 5, totalSpent: 3100000,
    addresses: [
      { fullAddress: "34 Bà Huyện Thanh Quan, Quận 3, TP.HCM", isDefault: true },
    ],
    recentOrders: [
      { orderNumber: "ORD-2025-014", date: "2025-03-02", total: 760000, status: "shipping" },
    ],
    reviews: [],
  },
  {
    id: "9", fullName: "Ngô Minh Thư", email: "thu.ngo@email.com",
    status: "active", registeredAt: "2025-01-10", lastLoginAt: "2025-03-06",
    totalOrders: 2, totalSpent: 1450000,
    addresses: [
      { fullAddress: "67 Võ Thị Sáu, Quận 3, TP.HCM", isDefault: true },
    ],
    recentOrders: [
      { orderNumber: "ORD-2025-016", date: "2025-03-06", total: 850000, status: "confirmed" },
    ],
    reviews: [
      { productName: "Shadowline Ring", rating: 4, comment: "Nhẫn đẹp, đóng gói cẩn thận.", date: "2025-02-28" },
    ],
  },
  {
    id: "10", fullName: "Đinh Thanh Tuyền", email: "tuyen.dinh@gmail.com", phone: "0903 456 789",
    status: "active", registeredAt: "2023-11-05", lastLoginAt: "2025-02-20",
    totalOrders: 19, totalSpent: 16400000,
    addresses: [
      { fullAddress: "15 Nguyễn Đình Chiểu, Quận 3, TP.HCM", isDefault: true },
    ],
    recentOrders: [
      { orderNumber: "ORD-2025-004", date: "2025-02-05", total: 2200000, status: "delivered" },
      { orderNumber: "ORD-2025-001", date: "2025-01-18", total: 1100000, status: "delivered" },
    ],
    reviews: [
      { productName: "Link Bracelet", rating: 5, comment: "Vòng tay chắc chắn, mẫu mã hiện đại.", date: "2025-02-06" },
    ],
  },
  {
    id: "11", fullName: "Phan Thị Cẩm Tú", email: "camtu.phan@email.com", phone: "0976 123 456",
    status: "active", registeredAt: "2024-02-14", lastLoginAt: "2025-03-07",
    totalOrders: 9, totalSpent: 7200000,
    addresses: [
      { fullAddress: "22 Cách Mạng Tháng 8, Quận Tân Bình, TP.HCM", isDefault: true },
    ],
    recentOrders: [
      { orderNumber: "ORD-2025-017", date: "2025-03-07", total: 1340000, status: "pending" },
    ],
    reviews: [],
  },
  {
    id: "12", fullName: "Trương Ngọc Hân", email: "han.truong@gmail.com",
    status: "locked", registeredAt: "2024-07-20",
    totalOrders: 0, totalSpent: 0,
    addresses: [],
    recentOrders: [],
    reviews: [],
  },
];

const PAGE_SIZE = 15;

// ─── Helpers ─────────────────────────────────────────────────────────────────
const formatVND = (val: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(val);

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

const getInitials = (name: string) =>
  name.split(" ").map(n => n[0]).join("").slice(-2).toUpperCase();

const ORDER_STATUS_MAP: Record<string, { label: string; className: string }> = {
  pending:    { label: "Pending",    className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  confirmed:  { label: "Confirmed",  className: "bg-blue-100 text-blue-700 border-blue-200" },
  shipping:   { label: "Shipping",   className: "bg-purple-100 text-purple-700 border-purple-200" },
  delivered:  { label: "Delivered",  className: "bg-green-100 text-green-700 border-green-200" },
  cancelled:  { label: "Cancelled",  className: "bg-red-100 text-red-700 border-red-200" },
};

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          size={13}
          className={i <= rating ? "fill-current" : "fill-none"}
          style={{ color: i <= rating ? "hsl(var(--gold))" : "hsl(var(--border))" }}
        />
      ))}
    </span>
  );
}

function CustomerAvatar({ customer, size = 32 }: { customer: Customer; size?: number }) {
  const isLarge = size >= 64;
  return (
    <div
      className={`rounded-full flex items-center justify-center font-semibold shrink-0`}
      style={{
        width: size, height: size,
        background: "hsl(var(--gold) / 0.15)",
        color: "hsl(var(--gold))",
        fontSize: isLarge ? 22 : 12,
      }}
    >
      {getInitials(customer.fullName)}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function AdminCustomers() {
  const [customers, setCustomers] = useState<Customer[]>(MOCK_CUSTOMERS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [lockTarget, setLockTarget] = useState<{ customer: Customer; action: "lock" | "unlock" } | null>(null);
  const [detailTab, setDetailTab] = useState("overview");

  // ── Filtering ───────────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return customers.filter(c => {
      const matchSearch = c.fullName.toLowerCase().includes(q) || c.email.toLowerCase().includes(q);
      const matchStatus = statusFilter === "all" || c.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [customers, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ── Lock / Unlock ───────────────────────────────────────────────────────────
  const confirmLockToggle = () => {
    if (!lockTarget) return;
    const { customer, action } = lockTarget;
    setCustomers(prev => prev.map(c =>
      c.id === customer.id ? { ...c, status: action === "lock" ? "locked" : "active" } : c
    ));
    // Sync detail view if open
    if (detailCustomer?.id === customer.id) {
      setDetailCustomer(prev => prev ? { ...prev, status: action === "lock" ? "locked" : "active" } : null);
    }
    setLockTarget(null);
  };

  const openDetail = (c: Customer) => {
    setDetailCustomer(c);
    setDetailTab("overview");
  };

  return (
    <div className="p-6 space-y-6">
      {/* ── Toolbar ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Customers</h1>
          <Badge variant="secondary" className="text-xs">{customers.length}</Badge>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
            <Input
              placeholder="Search by name or email..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 h-9 text-sm"
            />
          </div>
          <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
            <SelectTrigger className="h-9 w-36 text-sm">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="locked">Locked</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="h-9 gap-2 text-sm">
            <Download size={14} /> Export
          </Button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>Customer</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Registered</TableHead>
              <TableHead className="text-right">Orders</TableHead>
              <TableHead className="text-right">Total Spent</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-28">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-16 text-muted-foreground text-sm">
                  No customers found.
                </TableCell>
              </TableRow>
            ) : paginated.map(customer => (
              <TableRow key={customer.id} className="hover:bg-muted/30 transition-colors">
                {/* Avatar + Name + Email */}
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <CustomerAvatar customer={customer} size={32} />
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground text-sm leading-tight truncate">{customer.fullName}</p>
                      <p className="text-xs text-muted-foreground truncate">{customer.email}</p>
                    </div>
                  </div>
                </TableCell>

                {/* Phone */}
                <TableCell className="text-sm text-muted-foreground">
                  {customer.phone ?? "—"}
                </TableCell>

                {/* Registered */}
                <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                  {formatDate(customer.registeredAt)}
                </TableCell>

                {/* Orders */}
                <TableCell className="text-right text-sm font-medium">
                  {customer.totalOrders}
                </TableCell>

                {/* Total Spent */}
                <TableCell className="text-right text-sm font-medium">
                  {formatVND(customer.totalSpent)}
                </TableCell>

                {/* Status */}
                <TableCell>
                  {customer.status === "active"
                    ? <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100 text-xs">Active</Badge>
                    : <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 text-xs">Locked</Badge>
                  }
                </TableCell>

                {/* Actions */}
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline" size="sm"
                      className="h-7 px-2.5 text-xs"
                      onClick={() => openDetail(customer)}
                    >
                      View
                    </Button>
                    <Button
                      variant="ghost" size="icon"
                      className="h-7 w-7"
                      title={customer.status === "active" ? "Lock account" : "Unlock account"}
                      onClick={() => setLockTarget({ customer, action: customer.status === "active" ? "lock" : "unlock" })}
                    >
                      {customer.status === "active"
                        ? <Lock size={13} className="text-muted-foreground" />
                        : <LockOpen size={13} style={{ color: "hsl(var(--gold))" }} />
                      }
                    </Button>
                  </div>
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
            Showing {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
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

      {/* ── Customer Detail Dialog ── */}
      <Dialog open={!!detailCustomer} onOpenChange={open => !open && setDetailCustomer(null)}>
        <DialogContent className="max-w-[600px] max-h-[85vh] overflow-hidden flex flex-col">
          {detailCustomer && (
            <>
              <DialogHeader>
                {/* Header: avatar + name + email + meta */}
                <div className="flex items-start gap-4 pb-2">
                  <CustomerAvatar customer={detailCustomer} size={64} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <DialogTitle className="text-lg font-semibold">{detailCustomer.fullName}</DialogTitle>
                      {detailCustomer.status === "active"
                        ? <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100 text-xs">Active</Badge>
                        : <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 text-xs">Locked</Badge>
                      }
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{detailCustomer.email}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Registered {formatDate(detailCustomer.registeredAt)}
                    </p>
                  </div>
                </div>
              </DialogHeader>

              {/* Tabs */}
              <Tabs value={detailTab} onValueChange={setDetailTab} className="flex-1 overflow-hidden flex flex-col">
                <TabsList className="w-full">
                  <TabsTrigger value="overview" className="flex-1">Overview</TabsTrigger>
                  <TabsTrigger value="orders" className="flex-1">
                    Orders ({detailCustomer.recentOrders.length})
                  </TabsTrigger>
                  <TabsTrigger value="reviews" className="flex-1">
                    Reviews ({detailCustomer.reviews.length})
                  </TabsTrigger>
                </TabsList>

                <div className="flex-1 overflow-y-auto mt-3 pr-1">
                  {/* ── Overview Tab ── */}
                  <TabsContent value="overview" className="mt-0 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg bg-muted/40 p-3">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wide">Phone</Label>
                        <p className="text-sm font-medium mt-1">{detailCustomer.phone ?? "—"}</p>
                      </div>
                      <div className="rounded-lg bg-muted/40 p-3">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wide">Last Login</Label>
                        <p className="text-sm font-medium mt-1">
                          {detailCustomer.lastLoginAt ? formatDate(detailCustomer.lastLoginAt) : "Never"}
                        </p>
                      </div>
                      <div className="rounded-lg bg-muted/40 p-3">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wide">Total Orders</Label>
                        <p className="text-sm font-medium mt-1">{detailCustomer.totalOrders}</p>
                      </div>
                      <div className="rounded-lg bg-muted/40 p-3">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wide">Total Spent</Label>
                        <p className="text-sm font-medium mt-1" style={{ color: "hsl(var(--gold))" }}>
                          {formatVND(detailCustomer.totalSpent)}
                        </p>
                      </div>
                    </div>

                    {/* Addresses */}
                    <div>
                      <Label className="text-xs text-muted-foreground uppercase tracking-wide">Saved Addresses</Label>
                      {detailCustomer.addresses.length === 0 ? (
                        <p className="text-sm text-muted-foreground mt-2">No saved addresses.</p>
                      ) : (
                        <div className="space-y-2 mt-2">
                          {detailCustomer.addresses.map((addr, i) => (
                            <div key={i} className="flex items-start gap-2 rounded-lg border border-border p-2.5">
                              <p className="text-sm text-foreground flex-1">{addr.fullAddress}</p>
                              {addr.isDefault && (
                                <Badge variant="outline" className="text-xs shrink-0" style={{ borderColor: "hsl(var(--gold))", color: "hsl(var(--gold))" }}>
                                  Default
                                </Badge>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  {/* ── Orders Tab ── */}
                  <TabsContent value="orders" className="mt-0">
                    {detailCustomer.recentOrders.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-6 text-center">No orders yet.</p>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-xs">Order #</TableHead>
                            <TableHead className="text-xs">Date</TableHead>
                            <TableHead className="text-xs text-right">Total</TableHead>
                            <TableHead className="text-xs">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {detailCustomer.recentOrders.map(order => {
                            const s = ORDER_STATUS_MAP[order.status] ?? { label: order.status, className: "bg-muted text-muted-foreground" };
                            return (
                              <TableRow key={order.orderNumber}>
                                <TableCell className="font-mono text-xs font-semibold">{order.orderNumber}</TableCell>
                                <TableCell className="text-xs text-muted-foreground">{formatDate(order.date)}</TableCell>
                                <TableCell className="text-xs font-medium text-right">{formatVND(order.total)}</TableCell>
                                <TableCell>
                                  <Badge className={`text-xs ${s.className} hover:${s.className}`}>{s.label}</Badge>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    )}
                  </TabsContent>

                  {/* ── Reviews Tab ── */}
                  <TabsContent value="reviews" className="mt-0">
                    {detailCustomer.reviews.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-6 text-center">No reviews yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {detailCustomer.reviews.map((review, i) => (
                          <div key={i} className="rounded-lg border border-border p-3 space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-medium text-foreground">{review.productName}</p>
                              <span className="text-xs text-muted-foreground shrink-0">{formatDate(review.date)}</span>
                            </div>
                            <StarRating rating={review.rating} />
                            <p className="text-sm text-muted-foreground">{review.comment}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </div>
              </Tabs>

              {/* Footer: Lock/Unlock */}
              <DialogFooter className="pt-3 border-t border-border mt-3">
                {detailCustomer.status === "active" ? (
                  <Button
                    variant="outline"
                    className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                    onClick={() => setLockTarget({ customer: detailCustomer, action: "lock" })}
                  >
                    <Lock size={14} className="mr-2" /> Lock Account
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="border-green-600 text-green-700 hover:bg-green-50"
                    onClick={() => setLockTarget({ customer: detailCustomer, action: "unlock" })}
                  >
                    <LockOpen size={14} className="mr-2" /> Unlock Account
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Lock / Unlock AlertDialog ── */}
      <AlertDialog open={!!lockTarget} onOpenChange={open => !open && setLockTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {lockTarget?.action === "lock" ? "Lock Account?" : "Unlock Account?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {lockTarget?.action === "lock"
                ? "This will prevent the customer from logging in. You can unlock the account at any time."
                : `This will restore access for ${lockTarget?.customer.fullName}. They will be able to log in again.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmLockToggle}
              className={lockTarget?.action === "lock"
                ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                : "bg-green-600 text-white hover:bg-green-700"
              }
            >
              {lockTarget?.action === "lock" ? "Lock Account" : "Unlock Account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
