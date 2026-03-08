import { useState, useMemo } from "react";
import { format, subDays } from "date-fns";
import { CalendarIcon, Download } from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ReportExportDialog } from "@/components/admin/ReportExportDialog";

// ─── Chart style constants ──────────────────────────────────────────────────
const GOLD = "#C9A96E";
const GOLD_FILL = "rgba(201,169,110,0.3)";
const GOLD_SHADES = ["#C9A96E", "#D4B483", "#B8955A", "#E8C98A", "#A07B45"];
const GRID_COLOR = "#F0F0F0";
const STATUS_COLORS: Record<string, string> = {
  Delivered: "#22c55e",
  Pending: "#f59e0b",
  Processing: "#3b82f6",
  Cancelled: "#ef4444",
  Returned: "#8b5cf6",
};

// ─── Types ───────────────────────────────────────────────────────────────────
interface DailyData {
  date: string;
  revenue: number;
  orders: number;
  customers: number;
  delivered: number;
  cancelled: number;
  pending: number;
}

interface ProductPerf {
  name: string;
  category: string;
  sold: number;
  revenue: number;
  avgRating: number;
  returnRate: number;
}

interface TopCustomer {
  rank: number;
  name: string;
  email: string;
  orders: number;
  totalSpent: number;
}

// ─── Mock data ────────────────────────────────────────────────────────────────
function generateDailyData(days = 30): DailyData[] {
  return Array.from({ length: days }, (_, i) => {
    const revenue = Math.floor(Math.random() * 40_000_000) + 8_000_000;
    const orders = Math.floor(Math.random() * 40) + 10;
    const delivered = Math.floor(orders * 0.65);
    const cancelled = Math.floor(orders * 0.08);
    return {
      date: format(subDays(new Date(), days - 1 - i), "dd/MM"),
      revenue,
      orders,
      customers: Math.floor(Math.random() * 20) + 3,
      delivered,
      cancelled,
      pending: orders - delivered - cancelled,
    };
  });
}

const DAILY_DATA_90 = generateDailyData(90);

const CATEGORY_REVENUE = [
  { name: "Nhẫn", value: 280_000_000 },
  { name: "Dây chuyền", value: 210_000_000 },
  { name: "Hoa tai", value: 175_000_000 },
  { name: "Vòng tay", value: 140_000_000 },
  { name: "Bộ trang sức", value: 95_000_000 },
];

const PRODUCT_PERF: ProductPerf[] = [
  { name: "Nhẫn Arcus Gold", category: "Nhẫn", sold: 142, revenue: 71_000_000, avgRating: 4.8, returnRate: 1.2 },
  { name: "Dây Chuyền Halo", category: "Dây chuyền", sold: 118, revenue: 59_000_000, avgRating: 4.7, returnRate: 0.8 },
  { name: "Hoa Tai Eclipse", category: "Hoa tai", sold: 105, revenue: 42_000_000, avgRating: 4.6, returnRate: 1.5 },
  { name: "Vòng Span Bạc", category: "Vòng tay", sold: 98, revenue: 39_200_000, avgRating: 4.5, returnRate: 2.0 },
  { name: "Nhẫn Pantheon", category: "Nhẫn", sold: 87, revenue: 69_600_000, avgRating: 4.9, returnRate: 0.5 },
  { name: "Hoa Tai Oblique", category: "Hoa tai", sold: 82, revenue: 32_800_000, avgRating: 4.4, returnRate: 1.8 },
  { name: "Dây Chuyền Lintel", category: "Dây chuyền", sold: 74, revenue: 48_100_000, avgRating: 4.6, returnRate: 1.1 },
  { name: "Bộ Link Bracelet", category: "Bộ trang sức", sold: 65, revenue: 78_000_000, avgRating: 4.8, returnRate: 0.7 },
  { name: "Nhẫn Shadowline", category: "Nhẫn", sold: 61, revenue: 30_500_000, avgRating: 4.3, returnRate: 2.3 },
  { name: "Vòng Circular", category: "Vòng tay", sold: 57, revenue: 22_800_000, avgRating: 4.5, returnRate: 1.6 },
  { name: "Hoa Tai Organic", category: "Hoa tai", sold: 53, revenue: 26_500_000, avgRating: 4.7, returnRate: 0.9 },
  { name: "Dây Chuyền Eclipse", category: "Dây chuyền", sold: 48, revenue: 38_400_000, avgRating: 4.4, returnRate: 2.1 },
];

const TOP_CUSTOMERS: TopCustomer[] = [
  { rank: 1, name: "Nguyễn Thị Lan", email: "lan.nguyen@email.com", orders: 18, totalSpent: 45_600_000 },
  { rank: 2, name: "Trần Thị Mai", email: "mai.tran@email.com", orders: 14, totalSpent: 38_200_000 },
  { rank: 3, name: "Lê Thị Hoa", email: "hoa.le@email.com", orders: 11, totalSpent: 31_500_000 },
  { rank: 4, name: "Phạm Thị Thu", email: "thu.pham@email.com", orders: 9, totalSpent: 28_900_000 },
  { rank: 5, name: "Hoàng Thị Yến", email: "yen.hoang@email.com", orders: 8, totalSpent: 24_100_000 },
  { rank: 6, name: "Đỗ Thị Bích", email: "bich.do@email.com", orders: 7, totalSpent: 19_800_000 },
  { rank: 7, name: "Vũ Thị Linh", email: "linh.vu@email.com", orders: 6, totalSpent: 17_500_000 },
  { rank: 8, name: "Ngô Thị Hằng", email: "hang.ngo@email.com", orders: 6, totalSpent: 16_200_000 },
  { rank: 9, name: "Bùi Thị Trang", email: "trang.bui@email.com", orders: 5, totalSpent: 14_800_000 },
  { rank: 10, name: "Đặng Thị Nhung", email: "nhung.dang@email.com", orders: 5, totalSpent: 13_300_000 },
];

const CUSTOMER_SEGMENTS = [
  { segment: "1 đơn hàng", count: 485 },
  { segment: "2–5 đơn hàng", count: 312 },
  { segment: "5+ đơn hàng", count: 87 },
];

const WEEKLY_STATUS_DATA = [
  { week: "Tuần 1", Delivered: 48, Pending: 12, Processing: 8, Cancelled: 5, Returned: 2 },
  { week: "Tuần 2", Delivered: 52, Pending: 10, Processing: 9, Cancelled: 4, Returned: 1 },
  { week: "Tuần 3", Delivered: 45, Pending: 14, Processing: 7, Cancelled: 6, Returned: 3 },
  { week: "Tuần 4", Delivered: 58, Pending: 11, Processing: 10, Cancelled: 3, Returned: 2 },
];

// ─── Formatters ───────────────────────────────────────────────────────────────
const vnd = (n: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);

const vndCompact = (n: number) => {
  if (n >= 1_000_000_000) return `₫${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `₫${(n / 1_000_000).toFixed(0)}M`;
  return `₫${(n / 1_000).toFixed(0)}K`;
};

// ─── Sub-components ───────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, subColor }: { label: string; value: string; sub?: string; subColor?: string }) {
  return (
    <div className="rounded-lg border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold text-foreground">{value}</p>
      {sub && <p className={cn("mt-1 text-xs font-medium", subColor ?? "text-muted-foreground")}>{sub}</p>}
    </div>
  );
}

function DateBtn({ date, onSelect, placeholder }: { date?: Date; onSelect: (d?: Date) => void; placeholder: string }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className={cn("w-[148px] justify-start text-left text-sm font-normal", !date && "text-muted-foreground")}>
          <CalendarIcon className="mr-2 h-4 w-4" />
          {date ? format(date, "dd/MM/yyyy") : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar mode="single" selected={date} onSelect={onSelect} initialFocus className="p-3 pointer-events-auto" />
      </PopoverContent>
    </Popover>
  );
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number; name: string; color: string }[]; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background p-3 shadow-md text-xs">
      <p className="font-semibold mb-1 text-foreground">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: {typeof p.value === "number" && p.value > 10000 ? vnd(p.value) : p.value}</p>
      ))}
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────
export default function AdminReports() {
  const [dateFrom, setDateFrom] = useState<Date | undefined>(subDays(new Date(), 29));
  const [dateTo, setDateTo] = useState<Date | undefined>(new Date());
  const [comparePrev, setComparePrev] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("revenue");

  const dailyData = useMemo(() => DAILY_DATA_90.slice(-30), []);

  // Revenue tab KPIs
  const totalRevenue = useMemo(() => dailyData.reduce((s, d) => s + d.revenue, 0), [dailyData]);
  const totalOrders = useMemo(() => dailyData.reduce((s, d) => s + d.orders, 0), [dailyData]);
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  // Top 5 revenue days
  const top5Days = useMemo(
    () => [...dailyData].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    [dailyData],
  );

  // Products KPIs
  const totalSold = PRODUCT_PERF.reduce((s, p) => s + p.sold, 0);
  const totalUnitsRevenue = PRODUCT_PERF.reduce((s, p) => s + p.revenue, 0);
  const avgRating = (PRODUCT_PERF.reduce((s, p) => s + p.avgRating, 0) / PRODUCT_PERF.length).toFixed(1);

  // Orders KPIs
  const totalOrdersAll = dailyData.reduce((s, d) => s + d.orders, 0);
  const totalDelivered = dailyData.reduce((s, d) => s + d.delivered, 0);
  const totalCancelled = dailyData.reduce((s, d) => s + d.cancelled, 0);
  const completionRate = totalOrdersAll > 0 ? ((totalDelivered / totalOrdersAll) * 100).toFixed(1) : "0";
  const cancellationRate = totalOrdersAll > 0 ? ((totalCancelled / totalOrdersAll) * 100).toFixed(1) : "0";

  // Customers KPIs
  const newCustomers = dailyData.reduce((s, d) => s + d.customers, 0);

  // Category pie data for products tab
  const categoryPie = useMemo(() => {
    const map: Record<string, number> = {};
    PRODUCT_PERF.forEach((p) => { map[p.category] = (map[p.category] ?? 0) + p.sold; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, []);

  return (
    <div className="p-6 space-y-6">
      {/* Global filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        <DateBtn date={dateFrom} onSelect={setDateFrom} placeholder="Từ ngày" />
        <span className="text-muted-foreground text-sm">—</span>
        <DateBtn date={dateTo} onSelect={setDateTo} placeholder="Đến ngày" />
        <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
          <Checkbox checked={comparePrev} onCheckedChange={(v) => setComparePrev(!!v)} />
          So sánh kỳ trước
        </label>
        <div className="ml-auto">
          <Button
            size="sm"
            className="gap-2 rounded-none"
            style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
            onClick={() => setExportOpen(true)}
          >
            <Download size={14} /> Export Report
          </Button>
        </div>
      </div>

      <Tabs defaultValue="revenue" onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="revenue">Doanh thu</TabsTrigger>
          <TabsTrigger value="products">Sản phẩm</TabsTrigger>
          <TabsTrigger value="orders">Đơn hàng</TabsTrigger>
          <TabsTrigger value="customers">Khách hàng</TabsTrigger>
        </TabsList>

        {/* ── Tab 1: Revenue ──────────────────────────────────────────────── */}
        <TabsContent value="revenue" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard label="Tổng doanh thu" value={vnd(totalRevenue)} sub="+12.4% so với kỳ trước" subColor="text-green-600" />
            <KpiCard label="Giá trị đơn TB" value={vnd(avgOrderValue)} sub="Dựa trên tháng hiện tại" />
            <KpiCard label="Tăng trưởng DT" value="+12.4%" sub="So với tháng trước" subColor="text-green-600" />
          </div>

          {/* Area chart */}
          <div className="rounded-lg border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">Doanh thu theo ngày</h3>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={dailyData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={GOLD} stopOpacity={0.4} />
                    <stop offset="95%" stopColor={GOLD} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={vndCompact} tick={{ fontSize: 11 }} width={72} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="revenue" name="Doanh thu" stroke={GOLD} strokeWidth={2} fill="url(#goldGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Bar chart — revenue by category */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Doanh thu theo danh mục</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={CATEGORY_REVENUE} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={vndCompact} tick={{ fontSize: 11 }} width={68} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="value" name="Doanh thu" radius={[4, 4, 0, 0]}>
                    {CATEGORY_REVENUE.map((_, i) => (
                      <Cell key={i} fill={GOLD_SHADES[i % GOLD_SHADES.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Top 5 revenue days table */}
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Top 5 ngày doanh thu cao nhất</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ngày</TableHead>
                    <TableHead className="text-right">Doanh thu</TableHead>
                    <TableHead className="text-right">Đơn hàng</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {top5Days.map((d, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{d.date}</TableCell>
                      <TableCell className="text-right text-sm">{vnd(d.revenue)}</TableCell>
                      <TableCell className="text-right">{d.orders}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        {/* ── Tab 2: Products ─────────────────────────────────────────────── */}
        <TabsContent value="products" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard label="Tổng sản phẩm bán" value={String(PRODUCT_PERF.length)} sub="Sản phẩm có giao dịch" />
            <KpiCard label="Tổng đơn vị bán" value={totalSold.toLocaleString()} sub={vnd(totalUnitsRevenue)} />
            <KpiCard label="Đánh giá TB" value={`★ ${avgRating}`} sub="Từ 1,248 lượt đánh giá" subColor="text-amber-500" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Horizontal bar — top 10 selling */}
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Top 10 sản phẩm bán chạy</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={PRODUCT_PERF.slice(0, 10)} layout="vertical" margin={{ top: 4, right: 40, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="sold" name="Đã bán" fill={GOLD} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Pie chart — by category */}
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Doanh số theo danh mục</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={categoryPie} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine>
                    {categoryPie.map((_, i) => <Cell key={i} fill={GOLD_SHADES[i % GOLD_SHADES.length]} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Product performance table */}
          <div className="rounded-lg border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">Hiệu suất sản phẩm</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead className="text-right">Đã bán</TableHead>
                  <TableHead className="text-right">Doanh thu</TableHead>
                  <TableHead className="text-right">Đánh giá TB</TableHead>
                  <TableHead className="text-right">Tỷ lệ hoàn</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {PRODUCT_PERF.map((p, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium text-sm">{p.name}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{p.category}</Badge></TableCell>
                    <TableCell className="text-right">{p.sold}</TableCell>
                    <TableCell className="text-right text-sm">{vnd(p.revenue)}</TableCell>
                    <TableCell className="text-right text-amber-500 font-medium">★ {p.avgRating.toFixed(1)}</TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">{p.returnRate.toFixed(1)}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* ── Tab 3: Orders ───────────────────────────────────────────────── */}
        <TabsContent value="orders" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard label="Tổng đơn hàng" value={totalOrdersAll.toLocaleString()} sub="Trong kỳ đã chọn" />
            <KpiCard label="Tỷ lệ hoàn thành" value={`${completionRate}%`} sub={`${totalDelivered} đơn giao thành công`} subColor="text-green-600" />
            <KpiCard label="Tỷ lệ hủy" value={`${cancellationRate}%`} sub={`${totalCancelled} đơn bị hủy`} subColor="text-red-500" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Line chart — orders per day */}
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Đơn hàng theo ngày</h3>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={dailyData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="orders" name="Đơn hàng" stroke={GOLD} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Stacked bar — by status per week */}
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Trạng thái đơn theo tuần</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={WEEKLY_STATUS_DATA} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                  <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {Object.keys(STATUS_COLORS).map((k) => (
                    <Bar key={k} dataKey={k} stackId="a" fill={STATUS_COLORS[k]} radius={k === "Returned" ? [4, 4, 0, 0] : [0, 0, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Daily orders breakdown table */}
          <div className="rounded-lg border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">Phân tích đơn hàng theo ngày</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ngày</TableHead>
                  <TableHead className="text-right">Tổng</TableHead>
                  <TableHead className="text-right">Giao thành công</TableHead>
                  <TableHead className="text-right">Đang xử lý</TableHead>
                  <TableHead className="text-right">Đã hủy</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dailyData.slice(-10).reverse().map((d, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{d.date}</TableCell>
                    <TableCell className="text-right font-semibold">{d.orders}</TableCell>
                    <TableCell className="text-right text-green-600">{d.delivered}</TableCell>
                    <TableCell className="text-right text-amber-600">{d.pending}</TableCell>
                    <TableCell className="text-right text-red-500">{d.cancelled}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* ── Tab 4: Customers ────────────────────────────────────────────── */}
        <TabsContent value="customers" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard label="Khách hàng mới" value={newCustomers.toLocaleString()} sub="+8.2% so với kỳ trước" subColor="text-green-600" />
            <KpiCard label="Khách quay lại" value="68.4%" sub="So với tháng trước +3.1%" subColor="text-green-600" />
            <KpiCard label="Tỷ lệ rời bỏ" value="4.2%" sub="Giảm 0.8% so với kỳ trước" subColor="text-green-600" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Line chart — new customers */}
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Khách hàng mới theo ngày</h3>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={dailyData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="customers" name="Khách mới" stroke={GOLD} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Bar chart — customer segments */}
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Phân khúc khách hàng</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={CUSTOMER_SEGMENTS} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                  <XAxis dataKey="segment" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Khách hàng" fill={GOLD} radius={[4, 4, 0, 0]}>
                    {CUSTOMER_SEGMENTS.map((_, i) => (
                      <Cell key={i} fill={GOLD_SHADES[i % GOLD_SHADES.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top 10 customers table */}
          <div className="rounded-lg border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">Top 10 khách hàng chi tiêu cao nhất</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">Hạng</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right">Đơn hàng</TableHead>
                  <TableHead className="text-right">Tổng chi tiêu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {TOP_CUSTOMERS.map((c) => (
                  <TableRow key={c.rank}>
                    <TableCell>
                      <span className={cn("inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold", c.rank <= 3 ? "text-amber-700" : "text-muted-foreground bg-muted")} style={c.rank <= 3 ? { backgroundColor: GOLD_SHADES[c.rank - 1], color: "#fff" } : {}}>
                        {c.rank}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{c.email}</TableCell>
                    <TableCell className="text-right">{c.orders}</TableCell>
                    <TableCell className="text-right font-semibold text-sm">{vnd(c.totalSpent)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      <ReportExportDialog
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        currentTab={activeTab}
      />
    </div>
  );
}
