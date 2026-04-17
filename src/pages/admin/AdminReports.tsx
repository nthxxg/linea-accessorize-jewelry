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
  useRevenue,
  useAdminDashboard,
  useOrdersByStatus,
  useTopSelling,
  useProductsByStatus,
  useProductsByCategory,
} from "@/hooks/useAdminQueries";

// ─── Chart style constants ──────────────────────────────────────────────────
const BRAND = "#9CBCC9";
const BRAND_SHADES = ["#9CBCC9", "#B5D0D9", "#7BA9B9", "#CEE1E8", "#5B95A9"];
const GRID_COLOR = "#F0F0F0";
const STATUS_COLORS: Record<string, string> = {
  Delivered: "#22c55e",
  Pending: "#f59e0b",
  Processing: "#3b82f6",
  Cancelled: "#ef4444",
  Returned: "#8b5cf6",
};

// ─── Formatters ───────────────────────────────────────────────────────────────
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
        <p key={i} style={{ color: p.color }}>{p.name}: {typeof p.value === "number" && p.value > 10000 ? formatVND(p.value) : p.value}</p>
      ))}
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

  // ─── API hooks ──────────────────────────────────────────────
  const { data: revenueData, isLoading: revenueLoading } = useRevenue("30d");
  const { data: dashboard, isLoading: dashboardLoading } = useAdminDashboard();
  const { data: ordersByStatus, isLoading: ordersStatusLoading } = useOrdersByStatus();
  const { data: topSelling, isLoading: topSellingLoading } = useTopSelling(10);
  const { data: productsByStatus, isLoading: prodStatusLoading } = useProductsByStatus();
  const { data: productsByCategory, isLoading: prodCategoryLoading } = useProductsByCategory();

  // ─── Derived values ─────────────────────────────────────────
  const totalRevenue = dashboard?.totalRevenue ?? 0;
  const totalOrders = dashboard?.totalOrders ?? 0;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const revenueGrowth = dashboard?.revenueGrowth ?? 0;

  const chartData = useMemo(
    () => (revenueData ?? []).map((d) => ({ ...d, date: d.date && d.date.length > 5 ? format(new Date(d.date), "dd/MM") : (d.date ?? '') })),
    [revenueData],
  );

  // Top 5 revenue days
  const top5Days = useMemo(
    () => [...chartData].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    [chartData],
  );

  // Orders KPIs from ordersByStatus
  const totalOrdersAll = useMemo(
    () => (ordersByStatus ?? []).reduce((s, o) => s + o.count, 0),
    [ordersByStatus],
  );
  const deliveredCount = useMemo(
    () => (ordersByStatus ?? []).find((o) => o.status === "Delivered")?.count ?? 0,
    [ordersByStatus],
  );
  const cancelledCount = useMemo(
    () => (ordersByStatus ?? []).find((o) => o.status === "Cancelled")?.count ?? 0,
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

  const isLoading = revenueLoading || dashboardLoading;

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
          {dashboardLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCardSkeleton />
              <KpiCardSkeleton />
              <KpiCardSkeleton />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCard label={t("reports.revenue.totalRevenue")} value={formatVND(totalRevenue)} sub={revenueGrowth > 0 ? `+${revenueGrowth.toFixed(1)}% ${t("reports.revenue.vsPrevPeriod")}` : `${revenueGrowth.toFixed(1)}% ${t("reports.revenue.vsPrevPeriod")}`} subColor={revenueGrowth >= 0 ? "text-green-600" : "text-red-500"} />
              <KpiCard label={t("reports.revenue.avgOrderValue")} value={formatVND(avgOrderValue)} sub={t("reports.revenue.basedOnCurrentMonth")} />
              <KpiCard label={t("reports.revenue.revenueGrowth")} value={`${revenueGrowth >= 0 ? "+" : ""}${revenueGrowth.toFixed(1)}%`} sub={t("reports.revenue.vsLastMonth")} subColor={revenueGrowth >= 0 ? "text-green-600" : "text-red-500"} />
            </div>
          )}

          {/* Area chart */}
          {revenueLoading ? (
            <ChartSkeleton height={280} />
          ) : (
            <div className="rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.revenue.dailyTrend")}</h3>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="brandGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={BRAND} stopOpacity={0.4} />
                      <stop offset="95%" stopColor={BRAND} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={vndCompact} tick={{ fontSize: 11 }} width={72} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="revenue" name={t("reports.revenue.colRevenue")} stroke={BRAND} strokeWidth={2} fill="url(#brandGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Category revenue + Top 5 days */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {prodCategoryLoading ? (
              <ChartSkeleton height={220} />
            ) : (
              <div className="rounded-lg border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.revenue.byCategory")}</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={categoryPie} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} width={68} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" name={t("reports.orders.colCount")} radius={[4, 4, 0, 0]}>
                      {categoryPie.map((_, i) => (
                        <Cell key={i} fill={BRAND_SHADES[i % BRAND_SHADES.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Top 5 revenue days table */}
            {revenueLoading ? (
              <TableSkeleton rows={5} cols={3} />
            ) : (
              <div className="rounded-lg border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.revenue.top5Days")}</h3>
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
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Tab 2: Products ─────────────────────────────────────────────── */}
        <TabsContent value="products" className="space-y-6">
          {dashboardLoading || topSellingLoading ? (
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
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={topSellingChart} layout="vertical" margin={{ top: 4, right: 40, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 10 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="sold" name={t("reports.products.soldKey")} fill={BRAND} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Pie chart — by category */}
            {prodCategoryLoading ? (
              <ChartSkeleton height={300} />
            ) : (
              <div className="rounded-lg border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.revenue.byCategory")}</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={categoryPie} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine>
                      {categoryPie.map((_, i) => <Cell key={i} fill={BRAND_SHADES[i % BRAND_SHADES.length]} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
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
            {/* Revenue chart reused for orders context */}
            {revenueLoading ? (
              <ChartSkeleton height={240} />
            ) : (
              <div className="rounded-lg border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.revenue.dailyTrend")}</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tickFormatter={vndCompact} tick={{ fontSize: 11 }} width={72} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="revenue" name={t("reports.revenue.colRevenue")} stroke={BRAND} strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Bar chart — orders by status */}
            {ordersStatusLoading ? (
              <ChartSkeleton height={240} />
            ) : (
              <div className="rounded-lg border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">{t("reports.orders.byStatusChart")}</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={statusBarData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="value" name={t("reports.orders.ordersKey")} radius={[4, 4, 0, 0]}>
                      {statusBarData.map((d, i) => (
                        <Cell key={i} fill={STATUS_COLORS[d.name] ?? BRAND_SHADES[i % BRAND_SHADES.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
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
              <KpiCard label={t("reports.customers.avgRevenue")} value={formatVND(dashboard?.totalCustomers ? Math.round(totalRevenue / dashboard.totalCustomers) : 0)} sub={t("reports.customers.avgRevenueSubtitle")} />
            </div>
          )}

          <div className="rounded-lg border bg-card p-5">
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-lg font-semibold text-foreground mb-2">{t("reports.customers.detailReportTitle")}</p>
              <p className="text-sm text-muted-foreground max-w-md">
                {t("reports.customers.detailReportDesc")}
              </p>
            </div>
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
