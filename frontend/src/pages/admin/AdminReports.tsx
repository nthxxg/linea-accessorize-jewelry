import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { format, subDays } from "date-fns";
import { CalendarIcon, Download } from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";

import { cn, formatVND } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ReportExportDialog } from "@/components/admin/ReportExportDialog";
import {
  useAdminDashboard,
  useOrdersByStatus,
  useTopSelling,
  useProductsByStatus,
  useProductsByCategory,
  useRevenueComparison,
  useRevenueByCategory,
  useCustomerAnalytics,
} from "@/hooks/useAdminQueries";

// ─── Chart style constants ──────────────────────────────────────────────────
const BRAND = "#9CBCC9";
const PREVIOUS_COLOR = "#B0B0B0";
const CHART_COLORS = [
  "#9CBCC9", // brand teal-blue
  "#7CA5D4", // soft blue
  "#82C4A0", // sage green
  "#C4A882", // warm gold/sand
  "#B482C4", // muted lavender
  "#C48282", // rose/blush
  "#82B4C4", // sky blue
  "#A8C482", // yellow-green
];
const GRID_COLOR = "#F0F0F0";
const STATUS_COLORS: Record<string, string> = {
  PENDING: "#f59e0b",
  CONFIRMED: "#3b82f6",
  PACKAGING: "#6366f1",
  SHIPPING: "#8b5cf6",
  DELIVERED: "#22c55e",
  CANCELLED: "#ef4444",
  RETURN_REQUESTED: "#f97316",
  RETURNED: "#6b7280",
};

// ─── Formatters ───────────────────────────────────────────────────────────────
const vndCompact = (n: number) => {
  if (n >= 1_000_000_000) return `₫${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `₫${(n / 1_000_000).toFixed(0)}M`;
  return `₫${(n / 1_000).toFixed(0)}K`;
};

const toIsoDate = (d?: Date) => (d ? format(d, "yyyy-MM-dd") : undefined);
const toDisplay = (iso?: string) => (iso ? format(new Date(iso), "dd/MM") : "");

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

function KpiCardSkeleton() {
  return (
    <div className="rounded-lg border bg-card p-5 space-y-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-3 w-28" />
    </div>
  );
}

function ChartSkeleton({ height = 280 }: { height?: number }) {
  return (
    <div className="rounded-lg border bg-card p-5">
      <Skeleton className="h-4 w-48 mb-4" />
      <Skeleton className="w-full" style={{ height }} />
    </div>
  );
}

function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="rounded-lg border bg-card p-5 space-y-3">
      <Skeleton className="h-4 w-48 mb-4" />
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-4">
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton key={c} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

function EmptyState({ message, height = 280 }: { message: string; height?: number }) {
  return (
    <div
      className="flex items-center justify-center text-sm text-muted-foreground"
      style={{ height }}
    >
      {message}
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

// Truncate long product names for Y-axis labels
const truncateName = (name: string, maxLen = 22) =>
  name.length > maxLen ? name.slice(0, maxLen) + "…" : name;

// Only render inline label for pie slices ≥ 8% to avoid overlap on small slices
const renderPieLabel = ({ percent, x, y }: { percent: number; x: number; y: number }) => {
  if (percent < 0.08) return null;
  return (
    <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={11} fill="#374151">
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number; name: string; color: string }[]; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background p-3 shadow-md text-xs">
      <p className="font-semibold mb-1 text-foreground">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: {typeof p.value === "number" && p.value > 10000 ? formatVND(p.value) : p.value}</p>
      ))}
    </div>
  );
};

// Custom tooltip for compare-chart — shows both real dates
const CompareTooltip = ({
  active, payload,
  currentFn, prevFn,
}: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string; payload: { currentDate?: string; previousDate?: string } }>;
  currentFn: (iso?: string) => string;
  prevFn: (iso?: string) => string;
}) => {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-lg border bg-background p-3 shadow-md text-xs">
      {payload.map((p, i) => {
        const date = p.name.toLowerCase().includes("trước") ? prevFn(row.previousDate) : currentFn(row.currentDate);
        return (
          <p key={i} style={{ color: p.color }}>
            <span className="font-semibold">{p.name}</span> ({date}): {formatVND(p.value)}
          </p>
        );
      })}
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────
export default function AdminReports() {
  const { t } = useTranslation("admin");
  const [dateFrom, setDateFrom] = useState<Date | undefined>(subDays(new Date(), 29));
  const [dateTo, setDateTo] = useState<Date | undefined>(new Date());
  const [comparePrev, setComparePrev] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("revenue");

  const isoFrom = toIsoDate(dateFrom);
  const isoTo = toIsoDate(dateTo);

  // ─── API hooks ──────────────────────────────────────────────
  const { data: revenueComparison, isLoading: revenueLoading } = useRevenueComparison({
    dateFrom: isoFrom,
    dateTo: isoTo,
    compare: comparePrev,
  });
  const { data: revenueByCategory, isLoading: revenueByCategoryLoading } = useRevenueByCategory({
    dateFrom: isoFrom,
    dateTo: isoTo,
  });
  const { data: dashboard, isLoading: dashboardLoading } = useAdminDashboard();
  const { data: ordersByStatus, isLoading: ordersStatusLoading } = useOrdersByStatus();
  const { data: topSelling, isLoading: topSellingLoading } = useTopSelling(10);
  const { data: productsByStatus, isLoading: prodStatusLoading } = useProductsByStatus();
  const { data: productsByCategory, isLoading: prodCategoryLoading } = useProductsByCategory();
  const { data: customerAnalytics, isLoading: customersLoading } = useCustomerAnalytics(20);

  // ─── Derived values ─────────────────────────────────────────
  const summary = revenueComparison?.summary;
  const totalRevenue = summary?.currentTotal ?? 0;
  const totalOrders = summary?.currentOrders ?? 0;
  const avgOrderValue = summary?.avgOrderValue ?? 0;
  const growthPct = summary?.growthPct ?? null;

  // Merge current + previous series by index for side-by-side comparison.
  // Uses index-based labels ("Ngày 1", "Ngày 2"...) so a 5-day current vs 5-day
  // previous align horizontally. Real ISO dates preserved in payload for tooltip.
  const chartData = useMemo(() => {
    const curr = revenueComparison?.current ?? [];
    const prev = revenueComparison?.previous ?? [];
    const len = Math.max(curr.length, prev.length);
    if (len === 0) return [];
    const arr: Array<{ label: string; currentDate?: string; previousDate?: string; revenue?: number; previousRevenue?: number }> = [];
    for (let i = 0; i < len; i++) {
      const c = curr[i];
      const p = prev[i];
      arr.push({
        label: c ? format(new Date(c.date), "dd/MM") : (p ? `D${i + 1}` : ""),
        currentDate: c?.date,
        previousDate: p?.date,
        revenue: c?.revenue,
        previousRevenue: p?.revenue,
      });
    }
    return arr;
  }, [revenueComparison]);

  const top5Days = useMemo(() => {
    const curr = revenueComparison?.current ?? [];
    return [...curr]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
      .map((d) => ({ date: toDisplay(d.date), revenue: d.revenue }));
  }, [revenueComparison]);

  const categoryRevenue = useMemo(
    () => (revenueByCategory ?? []).map((c) => ({ name: c.category, value: c.revenue })),
    [revenueByCategory],
  );

  // Orders KPIs from ordersByStatus
  const totalOrdersAll = useMemo(
    () => (ordersByStatus ?? []).reduce((s, o) => s + o.count, 0),
    [ordersByStatus],
  );
  const deliveredCount = useMemo(
    () => (ordersByStatus ?? []).find((o) => o.status === "DELIVERED")?.count ?? 0,
    [ordersByStatus],
  );
  const cancelledCount = useMemo(
    () => (ordersByStatus ?? []).find((o) => o.status === "CANCELLED")?.count ?? 0,
    [ordersByStatus],
  );
  const completionRate = totalOrdersAll > 0 ? ((deliveredCount / totalOrdersAll) * 100).toFixed(1) : "0";
  const cancellationRate = totalOrdersAll > 0 ? ((cancelledCount / totalOrdersAll) * 100).toFixed(1) : "0";

  // Products by category for pie chart
  const categoryPie = useMemo(
    () => (productsByCategory ?? []).map((c) => ({ name: c.category, value: c.count })),
    [productsByCategory],
  );

  // Orders by status for bar chart
  const statusBarData = useMemo(
    () => (ordersByStatus ?? []).map((o) => ({ name: o.status, value: o.count })),
    [ordersByStatus],
  );

  // Top selling mapped for charts
  const topSellingChart = useMemo(
    () => (topSelling ?? []).map((p) => ({ name: p.productName, sold: p.totalQuantity, revenue: p.totalRevenue })),
    [topSelling],
  );

  // Growth KPI: null growthPct → "—" ; compare off → neutral message
  const growthDisplay = (() => {
    if (!comparePrev) return { value: "—", sub: t("reports.revenue.enableCompareToSee"), color: "text-muted-foreground" };
    if (growthPct === null || growthPct === undefined) return { value: t("reports.revenue.growthNotAvailable"), sub: t("reports.revenue.vsPrevPeriod"), color: "text-muted-foreground" };
    const sign = growthPct >= 0 ? "+" : "";
    const prevRange = summary?.previousRange;
    const rangeLabel = prevRange
      ? t("reports.revenue.periodLabel", { from: toDisplay(prevRange.from), to: toDisplay(prevRange.to) })
      : t("reports.revenue.vsPrevPeriod");
    return {
      value: `${sign}${growthPct.toFixed(1)}%`,
      sub: rangeLabel,
      color: growthPct >= 0 ? "text-green-600" : "text-red-500",
    };
  })();

  return (
    <div className="p-6 space-y-6">
      {/* Global filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        <DateBtn date={dateFrom} onSelect={setDateFrom} placeholder={t("reports.fromDate")} />
        <span className="text-muted-foreground text-sm">---</span>
        <DateBtn date={dateTo} onSelect={setDateTo} placeholder={t("reports.toDate")} />
        <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
          <Checkbox checked={comparePrev} onCheckedChange={(v) => setComparePrev(!!v)} />
          {t("reports.comparePeriod")}
        </label>
        <div className="ml-auto">
          <Button
            size="sm"
            className="gap-2 rounded-none"
            style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
            onClick={() => setExportOpen(true)}
          >
            <Download size={14} /> {t("reports.exportButton")}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="revenue" onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="revenue">{t("reports.tabRevenue")}</TabsTrigger>
          <TabsTrigger value="products">{t("reports.tabProducts")}</TabsTrigger>
          <TabsTrigger value="orders">{t("reports.tabOrders")}</TabsTrigger>
          <TabsTrigger value="customers">{t("reports.tabCustomers")}</TabsTrigger>
        </TabsList>

        {/* ── Tab 1: Revenue ──────────────────────────────────────────────── */}
        <TabsContent value="revenue" className="space-y-6">
          {revenueLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCardSkeleton />
              <KpiCardSkeleton />
              <KpiCardSkeleton />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCard
                label={t("reports.revenue.totalRevenue")}
                value={formatVND(totalRevenue)}
                sub={t("reports.revenue.basedOnSelectedRange")}
              />
              <KpiCard
                label={t("reports.revenue.avgOrderValue")}
                value={formatVND(avgOrderValue)}
                sub={`${totalOrders} ${t("reports.orders.ordersKey")}`}
              />
              <KpiCard
                label={t("reports.revenue.revenueGrowth")}
                value={growthDisplay.value}
                sub={growthDisplay.sub}
                subColor={growthDisplay.color}
              />
            </div>
          )}

          {/* Area chart */}
          {revenueLoading ? (
            <ChartSkeleton height={280} />
          ) : (
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.revenue.dailyTrend")}</h3>
              {chartData.length === 0 ? (
                <EmptyState message={t("reports.revenue.noData")} height={280} />
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="brandGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={BRAND} stopOpacity={0.4} />
                        <stop offset="95%" stopColor={BRAND} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tickFormatter={vndCompact} tick={{ fontSize: 11 }} width={72} />
                    <Tooltip content={<CompareTooltip currentFn={toDisplay} prevFn={toDisplay} />} />
                    {comparePrev && (
                      <Area
                        type="monotone"
                        dataKey="previousRevenue"
                        name={t("reports.revenue.previousPeriod")}
                        stroke={PREVIOUS_COLOR}
                        strokeDasharray="4 4"
                        strokeWidth={2}
                        fill="transparent"
                      />
                    )}
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name={t("reports.revenue.currentPeriod")}
                      stroke={BRAND}
                      strokeWidth={2}
                      fill="url(#brandGrad)"
                    />
                    {comparePrev && <Legend wrapperStyle={{ fontSize: 11 }} />}
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          )}

          {/* Revenue by category + Top 5 days */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {revenueByCategoryLoading ? (
              <ChartSkeleton height={220} />
            ) : (
              <div className="rounded-lg border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.revenue.revenueByCategory")}</h3>
                {categoryRevenue.length === 0 ? (
                  <EmptyState message={t("reports.revenue.noData")} height={220} />
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={categoryRevenue} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tickFormatter={vndCompact} tick={{ fontSize: 11 }} width={72} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="value" name={t("reports.revenue.colRevenue")} radius={[4, 4, 0, 0]}>
                        {categoryRevenue.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            )}

            {/* Top 5 revenue days table */}
            {revenueLoading ? (
              <TableSkeleton rows={5} cols={3} />
            ) : (
              <div className="rounded-lg border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.revenue.top5Days")}</h3>
                {top5Days.length === 0 ? (
                  <EmptyState message={t("reports.revenue.noData")} height={200} />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("reports.revenue.colDate")}</TableHead>
                        <TableHead className="text-right">{t("reports.revenue.colRevenue")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {top5Days.map((d, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-medium">{d.date}</TableCell>
                          <TableCell className="text-right text-sm">{formatVND(d.revenue)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Tab 2: Products ─────────────────────────────────────────────── */}
        <TabsContent value="products" className="space-y-6">
          {dashboardLoading || topSellingLoading || prodStatusLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCardSkeleton />
              <KpiCardSkeleton />
              <KpiCardSkeleton />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCard label={t("reports.products.totalProducts")} value={String(dashboard?.totalProducts ?? 0)} sub={t("reports.products.activeProducts")} />
              <KpiCard
                label={t("reports.products.totalUnitsSold")}
                value={(topSelling ?? []).reduce((s, p) => s + p.totalQuantity, 0).toLocaleString()}
                sub={formatVND((topSelling ?? []).reduce((s, p) => s + p.totalRevenue, 0))}
              />
              <KpiCard
                label={t("reports.products.productStatus")}
                value={`${(productsByStatus ?? []).length} ${t("reports.products.statusTypes")}`}
                sub={(productsByStatus ?? []).map((s) => `${s.status}: ${s.count}`).join(", ")}
              />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Horizontal bar — top 10 selling */}
            {topSellingLoading ? (
              <ChartSkeleton height={300} />
            ) : (
              <div className="rounded-lg border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.products.top10Chart")}</h3>
                {topSellingChart.length === 0 ? (
                  <EmptyState message={t("reports.revenue.noData")} height={300} />
                ) : (
                  <ResponsiveContainer width="100%" height={380}>
                    <BarChart data={topSellingChart} layout="vertical" margin={{ top: 4, right: 50, left: 8, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
                      <YAxis
                        dataKey="name"
                        type="category"
                        width={150}
                        tick={{ fontSize: 10 }}
                        tickFormatter={(v) => truncateName(v, 22)}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="sold" name={t("reports.products.soldKey")} radius={[0, 4, 4, 0]}>
                        {topSellingChart.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            )}

            {/* Pie chart — by category (count, not revenue) */}
            {prodCategoryLoading ? (
              <ChartSkeleton height={300} />
            ) : (
              <div className="rounded-lg border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.revenue.byCategory")}</h3>
                {categoryPie.length === 0 ? (
                  <EmptyState message={t("reports.revenue.noData")} height={300} />
                ) : (
                  <ResponsiveContainer width="100%" height={380}>
                    <PieChart>
                      <Pie
                        data={categoryPie}
                        cx="50%" cy="45%"
                        innerRadius={60} outerRadius={100}
                        dataKey="value"
                        label={renderPieLabel}
                        labelLine={false}
                      >
                        {categoryPie.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend
                        layout="horizontal"
                        verticalAlign="bottom"
                        align="center"
                        iconType="circle"
                        iconSize={8}
                        formatter={(value) => <span style={{ fontSize: 11 }}>{value}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            )}
          </div>

          {/* Top selling product table */}
          {topSellingLoading ? (
            <TableSkeleton rows={10} cols={4} />
          ) : (
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.products.performanceTable")}</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("reports.products.colProduct")}</TableHead>
                    <TableHead className="text-right">{t("reports.products.colSold")}</TableHead>
                    <TableHead className="text-right">{t("reports.revenue.colRevenue")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(topSelling ?? []).map((p, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium text-sm">{p.productName}</TableCell>
                      <TableCell className="text-right">{p.totalQuantity}</TableCell>
                      <TableCell className="text-right text-sm">{formatVND(p.totalRevenue)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* ── Tab 3: Orders ───────────────────────────────────────────────── */}
        <TabsContent value="orders" className="space-y-6">
          {ordersStatusLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCardSkeleton />
              <KpiCardSkeleton />
              <KpiCardSkeleton />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCard label={t("reports.orders.totalOrders")} value={totalOrdersAll.toLocaleString()} sub={t("reports.orders.inPeriod")} />
              <KpiCard label={t("reports.orders.completionRate")} value={`${completionRate}%`} sub={`${deliveredCount} ${t("reports.orders.successfulDeliveries")}`} subColor="text-green-600" />
              <KpiCard label={t("reports.orders.cancellationRate")} value={`${cancellationRate}%`} sub={`${cancelledCount} ${t("reports.orders.cancelledOrders")}`} subColor="text-red-500" />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily trend line — reuses current-period series */}
            {revenueLoading ? (
              <ChartSkeleton height={240} />
            ) : (
              <div className="rounded-lg border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.revenue.dailyTrend")}</h3>
                {chartData.length === 0 ? (
                  <EmptyState message={t("reports.revenue.noData")} height={240} />
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tickFormatter={vndCompact} tick={{ fontSize: 11 }} width={72} />
                      <Tooltip content={<CustomTooltip />} />
                      <Line type="monotone" dataKey="revenue" name={t("reports.revenue.colRevenue")} stroke={BRAND} strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            )}

            {/* Bar chart — orders by status */}
            {ordersStatusLoading ? (
              <ChartSkeleton height={240} />
            ) : (
              <div className="rounded-lg border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.orders.byStatusChart")}</h3>
                {statusBarData.length === 0 ? (
                  <EmptyState message={t("reports.revenue.noData")} height={240} />
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={statusBarData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="value" name={t("reports.orders.ordersKey")} radius={[4, 4, 0, 0]}>
                        {statusBarData.map((d, i) => (
                          <Cell key={i} fill={STATUS_COLORS[d.name] ?? CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            )}
          </div>

          {/* Orders by status breakdown table */}
          {ordersStatusLoading ? (
            <TableSkeleton rows={5} cols={2} />
          ) : (
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.orders.statusAnalysis")}</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("reports.orders.colStatus")}</TableHead>
                    <TableHead className="text-right">{t("reports.orders.colCount")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(ordersByStatus ?? []).map((o, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">
                        <Badge
                          variant="outline"
                          className="text-xs"
                          style={{ borderColor: STATUS_COLORS[o.status] ?? BRAND, color: STATUS_COLORS[o.status] ?? BRAND }}
                        >
                          {o.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold">{o.count}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* ── Tab 4: Customers ────────────────────────────────────────────── */}
        <TabsContent value="customers" className="space-y-6">
          {dashboardLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCardSkeleton />
              <KpiCardSkeleton />
              <KpiCardSkeleton />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCard label={t("reports.customers.totalCustomers")} value={(dashboard?.totalCustomers ?? 0).toLocaleString()} sub={t("reports.customers.registered")} />
              <KpiCard label={t("reports.orders.totalOrders")} value={(dashboard?.totalOrders ?? 0).toLocaleString()} sub={t("reports.orders.inPeriod")} />
              <KpiCard label={t("reports.customers.avgRevenue")} value={formatVND(dashboard?.totalCustomers ? Math.round((dashboard?.totalRevenue ?? 0) / dashboard.totalCustomers) : 0)} sub={t("reports.customers.avgRevenueSubtitle")} />
            </div>
          )}

          {customersLoading ? (
            <TableSkeleton rows={8} cols={6} />
          ) : (
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.customers.topCustomersTitle")}</h3>
              {(customerAnalytics ?? []).length === 0 ? (
                <EmptyState message={t("reports.customers.noCustomers")} height={200} />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("reports.customers.colName")}</TableHead>
                      <TableHead>{t("reports.customers.colEmail")}</TableHead>
                      <TableHead className="text-right">{t("reports.customers.colOrders")}</TableHead>
                      <TableHead className="text-right">{t("reports.customers.colTotalSpent")}</TableHead>
                      <TableHead className="text-right">{t("reports.customers.colAvgOrder")}</TableHead>
                      <TableHead>{t("reports.customers.colLastOrder")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(customerAnalytics ?? []).map((c) => (
                      <TableRow key={c.userId}>
                        <TableCell className="font-medium text-sm">{`${c.firstName} ${c.lastName}`.trim() || "—"}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{c.email}</TableCell>
                        <TableCell className="text-right">{c.orderCount}</TableCell>
                        <TableCell className="text-right text-sm">{formatVND(c.totalSpending)}</TableCell>
                        <TableCell className="text-right text-sm">{formatVND(c.avgOrderValue)}</TableCell>
                        <TableCell className="text-sm">{c.lastOrderDate ? format(new Date(c.lastOrderDate), "dd/MM/yyyy") : t("reports.customers.never")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          )}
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
