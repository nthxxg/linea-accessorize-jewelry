import { useState, useMemo } from "react";
import { format } from "date-fns";
import {
  Search,
  Download,
  X,
  ChevronLeft,
  ChevronRight,
  CalendarIcon,
} from "lucide-react";
import { PrintDocuments } from "@/components/admin/PrintDocuments";
import type { PrintableOrder } from "@/components/admin/PrintDocuments";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";

// ─── Types ────────────────────────────────────────────────────────────────────

type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipping"
  | "delivered"
  | "cancelled"
  | "return_requested";

type PaymentMethod = "COD" | "VNPAY" | "CARD";

interface OrderItem {
  name: string;
  variant: string;
  qty: number;
  price: number;
  imageUrl: string;
}

interface StatusHistoryEntry {
  status: string;
  updatedAt: string;
  updatedBy: string;
}

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  date: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  shippingAddress: string;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  statusHistory: StatusHistoryEntry[];
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_ORDERS: AdminOrder[] = [
  {
    id: "1", orderNumber: "ORD-2025-084", customerName: "Nguyễn Thị Lan", customerEmail: "lan.nguyen@email.com", phone: "0901 234 567", date: "2025-01-15T10:23:00Z", status: "shipping", paymentMethod: "VNPAY",
    items: [{ name: "Pantheon Earrings", variant: "Gold / One Size", qty: 1, price: 2_850_000, imageUrl: "/earrings-collection.png" }, { name: "Eclipse Necklace", variant: "18K Gold / 45cm", qty: 1, price: 4_200_000, imageUrl: "/rings-collection.png" }],
    shippingAddress: "123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh", subtotal: 7_050_000, shippingFee: 30_000, discount: 0, total: 7_080_000,
    statusHistory: [{ status: "pending", updatedAt: "2025-01-15T10:23:00Z", updatedBy: "System" }, { status: "confirmed", updatedAt: "2025-01-15T11:00:00Z", updatedBy: "Admin" }, { status: "shipping", updatedAt: "2025-01-15T14:00:00Z", updatedBy: "Admin" }],
  },
  {
    id: "2", orderNumber: "ORD-2025-083", customerName: "Trần Minh Châu", customerEmail: "chau.tran@email.com", phone: "0912 345 678", date: "2025-01-14T08:45:00Z", status: "confirmed", paymentMethod: "CARD",
    items: [{ name: "Halo Ring", variant: "Gold / Size 6", qty: 1, price: 2_850_000, imageUrl: "/rings-collection.png" }],
    shippingAddress: "45 Lê Lợi, Quận 3, TP. Hồ Chí Minh", subtotal: 2_850_000, shippingFee: 30_000, discount: 285_000, total: 2_595_000,
    statusHistory: [{ status: "pending", updatedAt: "2025-01-14T08:45:00Z", updatedBy: "System" }, { status: "confirmed", updatedAt: "2025-01-14T09:30:00Z", updatedBy: "Admin" }],
  },
  {
    id: "3", orderNumber: "ORD-2025-082", customerName: "Lê Thùy Linh", customerEmail: "linh.le@email.com", phone: "0923 456 789", date: "2025-01-14T07:12:00Z", status: "delivered", paymentMethod: "COD",
    items: [{ name: "Shadowline Bracelet", variant: "Silver / M", qty: 1, price: 2_250_000, imageUrl: "/arcus-bracelet.png" }, { name: "Oblique Cuff", variant: "Gold / L", qty: 2, price: 1_950_000, imageUrl: "/arcus-bracelet.png" }, { name: "Organic Drop Earrings", variant: "Gold / One Size", qty: 1, price: 1_650_000, imageUrl: "/earrings-collection.png" }],
    shippingAddress: "78 Hai Bà Trưng, Quận 1, TP. Hồ Chí Minh", subtotal: 7_800_000, shippingFee: 0, discount: 780_000, total: 7_020_000,
    statusHistory: [{ status: "pending", updatedAt: "2025-01-14T07:12:00Z", updatedBy: "System" }, { status: "confirmed", updatedAt: "2025-01-14T08:00:00Z", updatedBy: "Admin" }, { status: "shipping", updatedAt: "2025-01-14T10:00:00Z", updatedBy: "Admin" }, { status: "delivered", updatedAt: "2025-01-14T16:30:00Z", updatedBy: "System" }],
  },
  {
    id: "4", orderNumber: "ORD-2025-081", customerName: "Phạm Hà Phương", customerEmail: "phuong.pham@email.com", phone: "0934 567 890", date: "2025-01-13T15:30:00Z", status: "return_requested", paymentMethod: "VNPAY",
    items: [{ name: "Eclipse Necklace", variant: "18K Gold / 45cm", qty: 1, price: 4_200_000, imageUrl: "/rings-collection.png" }],
    shippingAddress: "12 Đinh Tiên Hoàng, Quận Bình Thạnh, TP. Hồ Chí Minh", subtotal: 4_200_000, shippingFee: 30_000, discount: 0, total: 4_230_000,
    statusHistory: [{ status: "pending", updatedAt: "2025-01-10T08:00:00Z", updatedBy: "System" }, { status: "confirmed", updatedAt: "2025-01-10T09:00:00Z", updatedBy: "Admin" }, { status: "shipping", updatedAt: "2025-01-11T10:00:00Z", updatedBy: "Admin" }, { status: "delivered", updatedAt: "2025-01-12T14:00:00Z", updatedBy: "System" }, { status: "return_requested", updatedAt: "2025-01-13T15:30:00Z", updatedBy: "Customer" }],
  },
  {
    id: "5", orderNumber: "ORD-2025-080", customerName: "Vũ Bích Ngọc", customerEmail: "ngoc.vu@email.com", phone: "0945 678 901", date: "2025-01-13T11:20:00Z", status: "cancelled", paymentMethod: "CARD",
    items: [{ name: "Link Chain Bracelet", variant: "Gold / 18cm", qty: 1, price: 2_100_000, imageUrl: "/arcus-bracelet.png" }],
    shippingAddress: "56 Pasteur, Quận 3, TP. Hồ Chí Minh", subtotal: 2_100_000, shippingFee: 30_000, discount: 0, total: 2_130_000,
    statusHistory: [{ status: "pending", updatedAt: "2025-01-13T11:20:00Z", updatedBy: "System" }, { status: "cancelled", updatedAt: "2025-01-13T12:00:00Z", updatedBy: "Customer" }],
  },
  {
    id: "6", orderNumber: "ORD-2025-079", customerName: "Đặng Thị Mai", customerEmail: "mai.dang@email.com", phone: "0956 789 012", date: "2025-01-12T09:05:00Z", status: "pending", paymentMethod: "COD",
    items: [{ name: "Pantheon Ring", variant: "Gold / Size 7", qty: 1, price: 3_150_000, imageUrl: "/rings-collection.png" }],
    shippingAddress: "99 Cách Mạng Tháng 8, Quận 10, TP. Hồ Chí Minh", subtotal: 3_150_000, shippingFee: 30_000, discount: 0, total: 3_180_000,
    statusHistory: [{ status: "pending", updatedAt: "2025-01-12T09:05:00Z", updatedBy: "System" }],
  },
  {
    id: "7", orderNumber: "ORD-2025-078", customerName: "Hoàng Thu Hương", customerEmail: "huong.hoang@email.com", phone: "0967 890 123", date: "2025-01-12T08:00:00Z", status: "confirmed", paymentMethod: "VNPAY",
    items: [{ name: "Halo Necklace", variant: "Diamond Pavé / 45cm", qty: 1, price: 5_100_000, imageUrl: "/rings-collection.png" }, { name: "Halo Ring", variant: "Gold / Size 5", qty: 1, price: 2_850_000, imageUrl: "/rings-collection.png" }],
    shippingAddress: "34 Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh", subtotal: 7_950_000, shippingFee: 0, discount: 795_000, total: 7_155_000,
    statusHistory: [{ status: "pending", updatedAt: "2025-01-12T08:00:00Z", updatedBy: "System" }, { status: "confirmed", updatedAt: "2025-01-12T09:00:00Z", updatedBy: "Admin" }],
  },
  {
    id: "8", orderNumber: "ORD-2025-077", customerName: "Bùi Ngọc Anh", customerEmail: "anh.bui@email.com", phone: "0978 901 234", date: "2025-01-11T16:45:00Z", status: "delivered", paymentMethod: "CARD",
    items: [{ name: "Eclipse Stud Earrings", variant: "Gold / One Size", qty: 1, price: 1_350_000, imageUrl: "/earrings-collection.png" }],
    shippingAddress: "67 Nguyễn Đình Chiểu, Quận 3, TP. Hồ Chí Minh", subtotal: 1_350_000, shippingFee: 30_000, discount: 0, total: 1_380_000,
    statusHistory: [{ status: "pending", updatedAt: "2025-01-11T16:45:00Z", updatedBy: "System" }, { status: "confirmed", updatedAt: "2025-01-11T17:00:00Z", updatedBy: "Admin" }, { status: "shipping", updatedAt: "2025-01-11T18:00:00Z", updatedBy: "Admin" }, { status: "delivered", updatedAt: "2025-01-11T22:00:00Z", updatedBy: "System" }],
  },
  {
    id: "9", orderNumber: "ORD-2025-076", customerName: "Ngô Thị Hoa", customerEmail: "hoa.ngo@email.com", phone: "0989 012 345", date: "2025-01-10T14:00:00Z", status: "shipping", paymentMethod: "VNPAY",
    items: [{ name: "Lintel Pendant", variant: "Gold / 45cm", qty: 1, price: 3_000_000, imageUrl: "/span-bracelet.png" }],
    shippingAddress: "88 Trần Hưng Đạo, Quận 5, TP. Hồ Chí Minh", subtotal: 3_000_000, shippingFee: 30_000, discount: 0, total: 3_030_000,
    statusHistory: [{ status: "pending", updatedAt: "2025-01-10T14:00:00Z", updatedBy: "System" }, { status: "confirmed", updatedAt: "2025-01-10T15:00:00Z", updatedBy: "Admin" }, { status: "shipping", updatedAt: "2025-01-10T17:00:00Z", updatedBy: "Admin" }],
  },
  {
    id: "10", orderNumber: "ORD-2025-075", customerName: "Đinh Thị Hà", customerEmail: "ha.dinh@email.com", phone: "0990 123 456", date: "2025-01-09T10:30:00Z", status: "pending", paymentMethod: "COD",
    items: [{ name: "Circular Pendant", variant: "Gold Vermeil / 40cm", qty: 1, price: 2_400_000, imageUrl: "/rings-collection.png" }, { name: "Eclipse Stud Earrings", variant: "Gold / One Size", qty: 1, price: 1_350_000, imageUrl: "/earrings-collection.png" }],
    shippingAddress: "21 Võ Văn Tần, Quận 3, TP. Hồ Chí Minh", subtotal: 3_750_000, shippingFee: 30_000, discount: 0, total: 3_780_000,
    statusHistory: [{ status: "pending", updatedAt: "2025-01-09T10:30:00Z", updatedBy: "System" }],
  },
];

// ─── Config ───────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; badge: string }
> = {
  pending:          { label: "Pending",          badge: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  confirmed:        { label: "Confirmed",        badge: "bg-blue-100 text-blue-700 border-blue-200" },
  shipping:         { label: "Shipping",         badge: "bg-purple-100 text-purple-700 border-purple-200" },
  delivered:        { label: "Delivered",        badge: "bg-green-100 text-green-700 border-green-200" },
  cancelled:        { label: "Cancelled",        badge: "bg-red-100 text-red-600 border-red-200" },
  return_requested: { label: "Return Requested", badge: "bg-orange-100 text-orange-700 border-orange-200" },
};

const PAYMENT_CONFIG: Record<PaymentMethod, string> = {
  COD:   "bg-gray-100 text-gray-600 border-gray-200",
  VNPAY: "bg-sky-100 text-sky-700 border-sky-200",
  CARD:  "bg-violet-100 text-violet-700 border-violet-200",
};

// Valid next states per status
const NEXT_STATES: Record<OrderStatus, OrderStatus[]> = {
  pending:          ["confirmed", "cancelled"],
  confirmed:        ["shipping", "cancelled"],
  shipping:         ["delivered"],
  delivered:        ["return_requested"],
  cancelled:        [],
  return_requested: [],
};

const TABS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all",             label: "All" },
  { value: "pending",         label: "Pending" },
  { value: "confirmed",       label: "Confirmed" },
  { value: "shipping",        label: "Shipping" },
  { value: "delivered",       label: "Delivered" },
  { value: "cancelled",       label: "Cancelled" },
  { value: "return_requested",label: "Return Requested" },
];

function formatVND(n: number) {
  return "₫ " + n.toLocaleString("vi-VN");
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// ─── Order Detail Sheet ───────────────────────────────────────────────────────

function OrderDetailSheet({
  order,
  onClose,
  onStatusUpdate,
}: {
  order: AdminOrder | null;
  onClose: () => void;
  onStatusUpdate: (id: string, newStatus: OrderStatus) => void;
}) {
  const [nextStatus, setNextStatus] = useState<OrderStatus | "">("");

  if (!order) return null;

  const nextStates = NEXT_STATES[order.status];

  const handleUpdate = () => {
    if (!nextStatus) return;
    onStatusUpdate(order.id, nextStatus as OrderStatus);
    setNextStatus("");
  };

  return (
    <Sheet open={!!order} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[480px] p-0 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <SheetHeader className="px-5 py-4 border-b border-border shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <SheetTitle className="font-mono text-sm font-semibold truncate">
                {order.orderNumber}
              </SheetTitle>
              <span
                className={cn(
                  "inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border shrink-0",
                  STATUS_CONFIG[order.status].badge
                )}
              >
                {STATUS_CONFIG[order.status].label}
              </span>
            </div>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
            >
              <X size={18} />
            </button>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto">
          <div className="p-5 space-y-5">
            {/* 1. Customer info */}
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Customer
              </h4>
              <div className="space-y-1 text-sm">
                <p className="font-medium text-foreground">{order.customerName}</p>
                <p className="text-muted-foreground">{order.customerEmail}</p>
                <p className="text-muted-foreground">{order.phone}</p>
              </div>
            </section>
            <Separator />

            {/* 2. Shipping address */}
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Shipping Address
              </h4>
              <p className="text-sm text-foreground leading-relaxed">{order.shippingAddress}</p>
            </section>
            <Separator />

            {/* 3. Items */}
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Items ({order.items.length})
              </h4>
              <div className="space-y-3">
                {order.items.map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-12 h-12 rounded-lg object-cover bg-muted shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.variant} · Qty {item.qty}</p>
                    </div>
                    <p className="text-sm font-medium text-foreground shrink-0">{formatVND(item.price * item.qty)}</p>
                  </div>
                ))}
              </div>
            </section>
            <Separator />

            {/* 4. Price breakdown */}
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Price Breakdown
              </h4>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="text-foreground">{formatVND(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="text-foreground">{order.shippingFee === 0 ? "Free" : formatVND(order.shippingFee)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Discount</span>
                    <span className="text-green-600">− {formatVND(order.discount)}</span>
                  </div>
                )}
                <Separator className="my-2" />
                <div className="flex justify-between font-semibold">
                  <span className="text-foreground">Total</span>
                  <span className="text-foreground">{formatVND(order.total)}</span>
                </div>
              </div>
            </section>
            <Separator />

            {/* 5. Payment */}
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Payment Method
              </h4>
              <span className={cn("inline-block px-2.5 py-1 rounded-full text-xs font-medium border", PAYMENT_CONFIG[order.paymentMethod])}>
                {order.paymentMethod}
              </span>
            </section>
            <Separator />

            {/* 6. Status update */}
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Status Update
              </h4>
              <div className="mb-3">
                <p className="text-xs text-muted-foreground mb-1">Current status</p>
                <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border", STATUS_CONFIG[order.status].badge)}>
                  {STATUS_CONFIG[order.status].label}
                </span>
              </div>
              {nextStates.length > 0 ? (
                <div className="flex gap-2">
                  <Select value={nextStatus} onValueChange={(v) => setNextStatus(v as OrderStatus)}>
                    <SelectTrigger className="rounded-none h-9 flex-1 text-sm">
                      <SelectValue placeholder="Select new status…" />
                    </SelectTrigger>
                    <SelectContent>
                      {nextStates.map((s) => (
                        <SelectItem key={s} value={s}>{STATUS_CONFIG[s].label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    onClick={handleUpdate}
                    disabled={!nextStatus}
                    className="rounded-none h-9 px-4 font-light shrink-0"
                    style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
                  >
                    Update
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No further status updates available.</p>
              )}

              {/* Status history */}
              <div className="mt-4 space-y-2">
                <p className="text-xs font-medium text-muted-foreground">History</p>
                {[...order.statusHistory].reverse().map((h, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <div
                      className="w-1.5 h-1.5 rounded-full mt-1 shrink-0"
                      style={{ background: i === 0 ? "hsl(var(--gold))" : "hsl(var(--border))" }}
                    />
                    <div>
                      <span className={cn("font-medium", i === 0 ? "text-foreground" : "text-muted-foreground")}>
                        {STATUS_CONFIG[h.status as OrderStatus]?.label ?? h.status}
                      </span>
                      <span className="text-muted-foreground"> · {formatDate(h.updatedAt)} · {h.updatedBy}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

const PER_PAGE = 15;

export default function AdminOrders() {
  const [orders, setOrders] = useState<AdminOrder[]>(MOCK_ORDERS);
  const [activeTab, setActiveTab] = useState<OrderStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: orders.length };
    orders.forEach((o) => {
      counts[o.status] = (counts[o.status] ?? 0) + 1;
    });
    return counts;
  }, [orders]);

  const filtered = useMemo(() => {
    let list = orders;
    if (activeTab !== "all") list = list.filter((o) => o.status === activeTab);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((o) => o.orderNumber.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q) || o.customerEmail.toLowerCase().includes(q));
    }
    if (dateFrom) list = list.filter((o) => new Date(o.date) >= dateFrom);
    if (dateTo) {
      const end = new Date(dateTo); end.setHours(23, 59, 59);
      list = list.filter((o) => new Date(o.date) <= end);
    }
    return list;
  }, [orders, activeTab, search, dateFrom, dateTo]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const handleStatusUpdate = (id: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const updated = {
          ...o,
          status: newStatus,
          statusHistory: [
            ...o.statusHistory,
            { status: newStatus, updatedAt: new Date().toISOString(), updatedBy: "Admin" },
          ],
        };
        if (selectedOrder?.id === id) setSelectedOrder(updated);
        return updated;
      })
    );
  };

  const handleTabChange = (tab: OrderStatus | "all") => {
    setActiveTab(tab);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* ── Status Tabs ── */}
      <div className="flex gap-0 border-b border-border overflow-x-auto">
        {TABS.map((tab) => {
          const count = tabCounts[tab.value] ?? 0;
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => handleTabChange(tab.value)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2.5 text-sm whitespace-nowrap border-b-2 transition-colors shrink-0",
                isActive
                  ? "border-[hsl(var(--gold))] text-foreground font-medium"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
              {count > 0 && (
                <span
                  className={cn(
                    "text-[10px] px-1.5 py-0.5 rounded-full font-medium",
                    isActive
                      ? "text-white"
                      : "bg-muted text-muted-foreground"
                  )}
                  style={isActive ? { background: "hsl(var(--gold))" } : undefined}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Toolbar ── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by order # or customer..."
            className="pl-8 h-9 rounded-none text-sm"
          />
        </div>

        {/* Date from */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("h-9 rounded-none text-sm gap-2 w-36", !dateFrom && "text-muted-foreground")}>
              <CalendarIcon size={14} />
              {dateFrom ? format(dateFrom, "MMM d, yyyy") : "From date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus className="p-3 pointer-events-auto" />
          </PopoverContent>
        </Popover>

        {/* Date to */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("h-9 rounded-none text-sm gap-2 w-36", !dateTo && "text-muted-foreground")}>
              <CalendarIcon size={14} />
              {dateTo ? format(dateTo, "MMM d, yyyy") : "To date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus className="p-3 pointer-events-auto" />
          </PopoverContent>
        </Popover>

        {(dateFrom || dateTo) && (
          <button
            onClick={() => { setDateFrom(undefined); setDateTo(undefined); }}
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
          >
            <X size={12} /> Clear dates
          </button>
        )}

        <Button variant="ghost" className="h-9 rounded-none text-sm gap-2 ml-auto border border-border">
          <Download size={14} /> Export CSV
        </Button>
      </div>

      {/* ── Table ── */}
      <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border">
              <tr className="text-left">
                <th className="px-5 py-3.5 text-xs font-medium text-muted-foreground">Order #</th>
                <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground">Customer</th>
                <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground hidden md:table-cell">Date</th>
                <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground hidden lg:table-cell">Items</th>
                <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground text-right">Total</th>
                <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground hidden xl:table-cell">Payment</th>
                <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground">Status</th>
                <th className="px-5 py-3.5 text-xs font-medium text-muted-foreground text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-muted-foreground text-sm">
                    No orders found
                  </td>
                </tr>
              ) : paginated.map((order) => (
                <tr key={order.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-5 py-3">
                    <span className="font-mono text-xs font-semibold text-foreground">{order.orderNumber}</span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm text-foreground">{order.customerName}</p>
                    <p className="text-xs text-muted-foreground">{order.customerEmail}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground hidden md:table-cell whitespace-nowrap">
                    {formatDate(order.date)}
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <div className="flex items-center gap-2">
                      <img src={order.items[0].imageUrl} alt="" className="w-8 h-8 rounded object-cover bg-muted" />
                      <span className="text-xs text-muted-foreground">{order.items.length} item{order.items.length > 1 ? "s" : ""}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-sm font-medium text-foreground whitespace-nowrap">
                    {formatVND(order.total)}
                  </td>
                  <td className="px-4 py-3 hidden xl:table-cell">
                    <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border", PAYMENT_CONFIG[order.paymentMethod])}>
                      {order.paymentMethod}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border whitespace-nowrap", STATUS_CONFIG[order.status].badge)}>
                      {STATUS_CONFIG[order.status].label}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedOrder(order)}
                        className="h-7 px-3 rounded-none text-xs"
                      >
                        View
                      </Button>
                      <PrintDocuments
                        order={{
                          id: order.id,
                          orderNumber: order.orderNumber,
                          orderedAt: order.date,
                          customer: {
                            fullName: order.customerName,
                            email: order.customerEmail,
                            phone: order.phone,
                            address: order.shippingAddress,
                          },
                          items: order.items.map((i) => ({
                            productName: i.name,
                            variant: i.variant,
                            quantity: i.qty,
                            unitPrice: i.price,
                            subtotal: i.price * i.qty,
                          })),
                          subtotal: order.subtotal,
                          shippingFee: order.shippingFee,
                          discount: order.discount,
                          total: order.total,
                          paymentMethod: order.paymentMethod as PrintableOrder["paymentMethod"],
                          paymentStatus:
                            order.status === "delivered"
                              ? "paid"
                              : order.status === "cancelled"
                              ? "refunded"
                              : "pending",
                        }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-border">
            <p className="text-xs text-muted-foreground">
              Showing {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} of {filtered.length}
            </p>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="h-7 w-7 p-0 rounded-none">
                <ChevronLeft size={13} />
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Button
                  key={p}
                  variant={p === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPage(p)}
                  className={cn("h-7 w-7 p-0 rounded-none text-xs", p === page && "bg-foreground text-background")}
                >
                  {p}
                </Button>
              ))}
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="h-7 w-7 p-0 rounded-none">
                <ChevronRight size={13} />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ── Detail Sheet ── */}
      <OrderDetailSheet
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onStatusUpdate={handleStatusUpdate}
      />
    </div>
  );
}
