import { useMemo, useState } from "react";
import {
  TrendingUp,
  ShoppingBag,
  Users,
  BarChart2,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChartDataPoint {
  date: string;
  revenue: number;
}

interface RecentOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  date: string;
  total: number;
  status: "pending" | "confirmed" | "shipping" | "delivered" | "cancelled";
}

interface LowStockItem {
  id: string;
  name: string;
  imageUrl: string;
  stock: number;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

function generateChartData(days: number): ChartDataPoint[] {
  const data: ChartDataPoint[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    data.push({
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      revenue: Math.floor(Math.random() * 8_000_000 + 2_000_000),
    });
  }
  return data;
}

const CHART_DATA_90 = generateChartData(90);

const RECENT_ORDERS: RecentOrder[] = [
  { id: "1", orderNumber: "ORD-2025-084", customerName: "Nguyễn Thị Lan", date: "2025-01-15", total: 5_700_000, status: "shipping" },
  { id: "2", orderNumber: "ORD-2025-083", customerName: "Trần Minh Châu", date: "2025-01-14", total: 2_850_000, status: "confirmed" },
  { id: "3", orderNumber: "ORD-2025-082", customerName: "Lê Thùy Linh", date: "2025-01-14", total: 9_100_000, status: "delivered" },
  { id: "4", orderNumber: "ORD-2025-081", customerName: "Phạm Hà Phương", date: "2025-01-13", total: 4_200_000, status: "delivered" },
  { id: "5", orderNumber: "ORD-2025-080", customerName: "Vũ Bích Ngọc", date: "2025-01-13", total: 6_300_000, status: "cancelled" },
  { id: "6", orderNumber: "ORD-2025-079", customerName: "Đặng Thị Mai", date: "2025-01-12", total: 3_450_000, status: "pending" },
  { id: "7", orderNumber: "ORD-2025-078", customerName: "Hoàng Thu Hương", date: "2025-01-12", total: 7_800_000, status: "confirmed" },
  { id: "8", orderNumber: "ORD-2025-077", customerName: "Bùi Ngọc Anh", date: "2025-01-11", total: 1_950_000, status: "delivered" },
];

const LOW_STOCK: LowStockItem[] = [
  { id: "1", name: "Pantheon Earrings", imageUrl: "/arcus-bracelet.png", stock: 2 },
  { id: "2", name: "Eclipse Necklace", imageUrl: "/span-bracelet.png", stock: 4 },
  { id: "3", name: "Halo Ring (Size 6)", imageUrl: "/rings-collection.png", stock: 7 },
  { id: "4", name: "Shadowline Bracelet", imageUrl: "/earrings-collection.png", stock: 3 },
  { id: "5", name: "Lintel Pendant Gold", imageUrl: "/arcus-bracelet.png", stock: 9 },
  { id: "6", name: "Oblique Cuff", imageUrl: "/span-bracelet.png", stock: 1 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  RecentOrder["status"],
  { label: string; className: string }
> = {
  pending:   { label: "Pending",   className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  confirmed: { label: "Confirmed", className: "bg-blue-100 text-blue-700 border-blue-200" },
  shipping:  { label: "Shipping",  className: "bg-purple-100 text-purple-700 border-purple-200" },
  delivered: { label: "Delivered", className: "bg-green-100 text-green-700 border-green-200" },
  cancelled: { label: "Cancelled", className: "bg-red-100 text-red-700 border-red-200" },
};

function formatVND(n: number) {
  return "₫ " + n.toLocaleString("vi-VN");
}

// ─── Custom chart tooltip ─────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-background border border-border rounded-lg px-3 py-2 shadow-md text-xs">
      <p className="text-muted-foreground mb-1">{label}</p>
      <p className="font-semibold text-foreground">
        {formatVND(payload[0].value)}
      </p>
    </div>
  );
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────

interface KpiCardProps {
  label: string;
  value: string;
  trend: number;
  icon: React.ElementType;
}

function KpiCard({ label, value, trend, icon: Icon }: KpiCardProps) {
  const up = trend >= 0;
  return (
    <div className="bg-background rounded-2xl p-5 shadow-sm border border-border">
      <div className="flex items-start justify-between mb-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: "hsl(var(--gold) / 0.12)" }}
        >
          <Icon size={17} style={{ color: "hsl(var(--gold))" }} />
        </div>
      </div>
      <p className="text-2xl font-semibold text-foreground tracking-tight">{value}</p>
      <div className="flex items-center gap-1 mt-2">
        {up ? (
          <ArrowUpRight size={14} className="text-green-500 shrink-0" />
        ) : (
          <ArrowDownRight size={14} className="text-red-400 shrink-0" />
        )}
        <span className={cn("text-xs font-medium", up ? "text-green-500" : "text-red-400")}>
          {trend > 0 ? "+" : ""}{trend}%
        </span>
        <span className="text-xs text-muted-foreground">vs last month</span>
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const [period, setPeriod] = useState("30");

  const chartData = useMemo(() => {
    const days = parseInt(period);
    return CHART_DATA_90.slice(-days);
  }, [period]);

  // X-axis tick: show every Nth label to avoid crowding
  const tickInterval = period === "7" ? 0 : period === "30" ? 4 : 9;

  return (
    <div className="space-y-6">
      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Total Revenue"     value="₫ 142,500,000" trend={12.5}  icon={TrendingUp} />
        <KpiCard label="Total Orders"      value="284"            trend={8.2}   icon={ShoppingBag} />
        <KpiCard label="New Customers"     value="47"             trend={-3.1}  icon={Users} />
        <KpiCard label="Conversion Rate"   value="3.4%"           trend={0.8}   icon={BarChart2} />
      </div>

      {/* ── Revenue Chart ── */}
      <div className="bg-background rounded-2xl p-5 shadow-sm border border-border">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-semibold text-sm text-foreground">Revenue Overview</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Daily revenue trend</p>
          </div>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="h-8 w-36 text-xs rounded-lg">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="goldGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="hsl(36 47% 61%)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="hsl(36 47% 61%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 90%)" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: "hsl(0 0% 45%)" }}
              axisLine={false}
              tickLine={false}
              interval={tickInterval}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "hsl(0 0% 45%)" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `₫${(v / 1_000_000).toFixed(0)}M`}
              width={52}
            />
            <RechartsTooltip content={<ChartTooltip />} cursor={{ stroke: "hsl(36 47% 61%)", strokeWidth: 1, strokeDasharray: "4 2" }} />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="hsl(36 47% 61%)"
              strokeWidth={2}
              fill="url(#goldGradient)"
              dot={false}
              activeDot={{ r: 4, fill: "hsl(36 47% 61%)", strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* ── Bottom row ── */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        {/* Recent Orders — 60% */}
        <div className="xl:col-span-3 bg-background rounded-2xl p-5 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm text-foreground">Recent Orders</h3>
            <Link
              to="/admin/orders"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              View All Orders →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-border">
                  <th className="pb-2.5 text-xs font-medium text-muted-foreground">Order #</th>
                  <th className="pb-2.5 text-xs font-medium text-muted-foreground">Customer</th>
                  <th className="pb-2.5 text-xs font-medium text-muted-foreground hidden sm:table-cell">Date</th>
                  <th className="pb-2.5 text-xs font-medium text-muted-foreground text-right">Total</th>
                  <th className="pb-2.5 text-xs font-medium text-muted-foreground text-right">Status</th>
                  <th className="pb-2.5 text-xs font-medium text-muted-foreground text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {RECENT_ORDERS.map((order) => {
                  const s = STATUS_CONFIG[order.status];
                  return (
                    <tr key={order.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 font-mono text-xs text-muted-foreground">{order.orderNumber}</td>
                      <td className="py-3 text-foreground text-xs">{order.customerName}</td>
                      <td className="py-3 text-xs text-muted-foreground hidden sm:table-cell">
                        {new Date(order.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </td>
                      <td className="py-3 text-right text-xs font-medium text-foreground whitespace-nowrap">
                        {formatVND(order.total)}
                      </td>
                      <td className="py-3 text-right">
                        <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border", s.className)}>
                          {s.label}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button className="p-1 text-muted-foreground hover:text-foreground transition-colors">
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Alerts — 40% */}
        <div className="xl:col-span-2 bg-background rounded-2xl p-5 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm text-foreground">Low Stock Alerts</h3>
            <Link
              to="/admin/inventory"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              View All →
            </Link>
          </div>
          <div className="space-y-1">
            {LOW_STOCK.map((item, i) => (
              <div key={item.id}>
                <div className="flex items-center gap-3 py-2.5">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-8 h-8 rounded-md object-cover shrink-0 bg-muted"
                  />
                  <p className="text-sm text-foreground flex-1 min-w-0 truncate">{item.name}</p>
                  <span
                    className={cn(
                      "text-xs font-semibold px-2 py-0.5 rounded-full shrink-0",
                      item.stock < 5
                        ? "bg-red-100 text-red-600"
                        : "bg-yellow-100 text-yellow-700"
                    )}
                  >
                    {item.stock} left
                  </span>
                </div>
                {i < LOW_STOCK.length - 1 && <Separator />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
