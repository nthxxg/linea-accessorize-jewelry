import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  TrendingUp,
  ShoppingBag,
  Users,
  BarChart2,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  Package,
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
  type TooltipProps,
} from "recharts";
import { cn, formatVND } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminDashboard,
  useRevenue,
  useLowStock,
  useAdminOrders,
} from "@/hooks/useAdminQueries";
import type { OrderStatus } from "@/types/api.types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_CLASS: Record<string, string> = {
  PENDING:          "bg-yellow-100 text-yellow-700 border-yellow-200",
  CONFIRMED:        "bg-blue-100 text-blue-700 border-blue-200",
  PACKAGING:        "bg-indigo-100 text-indigo-700 border-indigo-200",
  SHIPPING:         "bg-purple-100 text-purple-700 border-purple-200",
  DELIVERED:        "bg-green-100 text-green-700 border-green-200",
  CANCELLED:        "bg-red-100 text-red-700 border-red-200",
  RETURN_REQUESTED: "bg-orange-100 text-orange-700 border-orange-200",
  RETURNED:         "bg-gray-100 text-gray-700 border-gray-200",
};

const PERIOD_TO_RANGE: Record<string, string> = {
  "7": "7d",
  "30": "30d",
  "90": "90d",
};

// ─── Custom chart tooltip ─────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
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
  trend?: number;
  vsLastMonth?: string;
  icon: React.ElementType;
  iconColor?: string;
  iconBg?: string;
}

function KpiCard({ label, value, trend, vsLastMonth = "", icon: Icon, iconColor, iconBg }: KpiCardProps) {
  const up = trend !== undefined && trend >= 0;
  return (
    <div className="bg-background rounded-2xl p-5 shadow-sm border border-border">
      <div className="flex items-start justify-between mb-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: iconBg ?? "hsl(var(--brand) / 0.12)" }}
        >
          <Icon size={17} style={{ color: iconColor ?? "hsl(var(--brand))" }} />
        </div>
      </div>
      <p className="text-2xl font-semibold text-foreground tracking-tight">{value}</p>
      {trend !== undefined && (
        <div className="flex items-center gap-1 mt-2">
          {up ? (
            <ArrowUpRight size={14} className="text-green-500 shrink-0" />
          ) : (
            <ArrowDownRight size={14} className="text-red-400 shrink-0" />
          )}
          <span className={cn("text-xs font-medium", up ? "text-green-500" : "text-red-400")}>
            {trend > 0 ? "+" : ""}{trend}%
          </span>
          <span className="text-xs text-muted-foreground">{vsLastMonth}</span>
        </div>
      )}
    </div>
  );
}

function KpiCardSkeleton() {
  return (
    <div className="bg-background rounded-2xl p-5 shadow-sm border border-border">
      <div className="flex items-start justify-between mb-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="w-9 h-9 rounded-xl" />
      </div>
      <Skeleton className="h-8 w-32 mb-2" />
      <Skeleton className="h-3 w-28" />
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const { t } = useTranslation("admin");
  const [period, setPeriod] = useState("30");

  const { data: dashboard, isLoading: dashboardLoading } = useAdminDashboard();
  const { data: revenueData, isLoading: revenueLoading } = useRevenue(PERIOD_TO_RANGE[period]);
  const { data: lowStockData, isLoading: lowStockLoading } = useLowStock();
  const { data: ordersResponse, isLoading: ordersLoading } = useAdminOrders({
    limit: 8,
    sort: "createdAt",
    order: "desc",
  });

  const chartData = useMemo(() => {
    if (!revenueData) return [];
    return revenueData.map((point) => ({
      date: new Date(point.date).toLocaleDateString("vi-VN", { month: "short", day: "numeric" }),
      revenue: point.revenue,
    }));
  }, [revenueData]);

  const recentOrders = ordersResponse?.data ?? [];

  const tickInterval = period === "7" ? 0 : period === "30" ? 4 : 9;

  return (
    <div className="space-y-6">
      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {dashboardLoading ? (
          <>
            <KpiCardSkeleton />
            <KpiCardSkeleton />
            <KpiCardSkeleton />
            <KpiCardSkeleton />
          </>
        ) : dashboard ? (
          <>
            <KpiCard
              label={t("dashboard.kpi.revenue")}
              value={formatVND(dashboard.totalRevenue ?? 0)}
              trend={dashboard.revenueGrowth}
              vsLastMonth={t("dashboard.kpi.vsLastMonth")}
              icon={TrendingUp}
              iconColor="#16a34a"
              iconBg="#16a34a1f"
            />
            <KpiCard
              label={t("dashboard.kpi.orders")}
              value={(dashboard.totalOrders ?? 0).toLocaleString("vi-VN")}
              trend={dashboard.orderGrowth}
              vsLastMonth={t("dashboard.kpi.vsLastMonth")}
              icon={ShoppingBag}
              iconColor="#0d9488"
              iconBg="#0d94881f"
            />
            <KpiCard
              label={t("dashboard.kpi.customers")}
              value={(dashboard.totalCustomers ?? 0).toLocaleString("vi-VN")}
              vsLastMonth={t("dashboard.kpi.vsLastMonth")}
              icon={Users}
              iconColor="#635bff"
              iconBg="#635bff1f"
            />
            <KpiCard
              label={t("dashboard.kpi.products")}
              value={(dashboard.totalProducts ?? 0).toLocaleString("vi-VN")}
              vsLastMonth={t("dashboard.kpi.vsLastMonth")}
              icon={BarChart2}
              iconColor="#f97316"
              iconBg="#f973161f"
            />
          </>
        ) : null}
      </div>

      {/* ── Revenue Chart ── */}
      <div className="bg-background rounded-2xl p-5 shadow-sm border border-border">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-semibold text-sm text-foreground">{t("dashboard.chart.revenueOverview")}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{t("dashboard.chart.dailyTrend")}</p>
          </div>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="h-8 w-36 text-xs rounded-lg">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">{t("dashboard.chart.period7")}</SelectItem>
              <SelectItem value="30">{t("dashboard.chart.period30")}</SelectItem>
              <SelectItem value="90">{t("dashboard.chart.period90")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {revenueLoading ? (
          <Skeleton className="w-full h-[240px] rounded-lg" />
        ) : chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="brandGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#635bff" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#635bff" stopOpacity={0} />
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
              <RechartsTooltip content={<ChartTooltip />} cursor={{ stroke: "#635bff", strokeWidth: 1, strokeDasharray: "4 2" }} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#635bff"
                strokeWidth={2}
                fill="url(#brandGradient)"
                dot={false}
                activeDot={{ r: 4, fill: "#635bff", strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-[240px] text-sm text-muted-foreground">
            {t("dashboard.chart.noData")}
          </div>
        )}
      </div>

      {/* ── Bottom row ── */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        {/* Recent Orders — 60% */}
        <div className="xl:col-span-3 bg-background rounded-2xl p-5 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm text-foreground">{t("dashboard.recentOrders.title")}</h3>
            <Link
              to="/quan-tri/don-hang"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {t("dashboard.recentOrders.viewAll")}
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-border">
                  <th className="pb-2.5 text-xs font-medium text-muted-foreground">{t("dashboard.recentOrders.colCode")}</th>
                  <th className="pb-2.5 text-xs font-medium text-muted-foreground">{t("dashboard.recentOrders.colCustomer")}</th>
                  <th className="pb-2.5 text-xs font-medium text-muted-foreground hidden sm:table-cell">{t("dashboard.recentOrders.colDate")}</th>
                  <th className="pb-2.5 text-xs font-medium text-muted-foreground text-right">{t("dashboard.recentOrders.colTotal")}</th>
                  <th className="pb-2.5 text-xs font-medium text-muted-foreground text-right">{t("dashboard.recentOrders.colStatus")}</th>
                  <th className="pb-2.5 text-xs font-medium text-muted-foreground text-right">{t("dashboard.recentOrders.colActions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ordersLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td className="py-3"><Skeleton className="h-4 w-24" /></td>
                      <td className="py-3"><Skeleton className="h-4 w-28" /></td>
                      <td className="py-3 hidden sm:table-cell"><Skeleton className="h-4 w-16" /></td>
                      <td className="py-3"><Skeleton className="h-4 w-20 ml-auto" /></td>
                      <td className="py-3"><Skeleton className="h-5 w-16 ml-auto rounded-full" /></td>
                      <td className="py-3"><Skeleton className="h-5 w-5 ml-auto rounded" /></td>
                    </tr>
                  ))
                ) : recentOrders.length > 0 ? (
                  recentOrders.map((order) => {
                    const statusClass = STATUS_CLASS[order.orderStatus] ?? "bg-gray-100 text-gray-700 border-gray-200";
                    return (
                      <tr key={order.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 font-mono text-xs text-muted-foreground">{order.orderCode}</td>
                        <td className="py-3 text-foreground text-xs">{order.recipientName}</td>
                        <td className="py-3 text-xs text-muted-foreground hidden sm:table-cell">
                          {new Date(order.createdAt).toLocaleDateString("vi-VN", { month: "short", day: "numeric" })}
                        </td>
                        <td className="py-3 text-right text-xs font-medium text-foreground whitespace-nowrap">
                          {formatVND(order.finalAmount ?? 0)}
                        </td>
                        <td className="py-3 text-right">
                          <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border", statusClass)}>
                            {t(`orderStatus.${order.orderStatus}`)}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            to="/quan-tri/don-hang"
                            className="p-1 text-muted-foreground hover:text-foreground transition-colors inline-block"
                          >
                            <Eye size={14} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                      {t("dashboard.recentOrders.empty")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Alerts — 40% */}
        <div className="xl:col-span-2 bg-background rounded-2xl p-5 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm text-foreground">{t("dashboard.lowStock.title")}</h3>
            <Link
              to="/quan-tri/kho-hang"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {t("dashboard.lowStock.viewAll")}
            </Link>
          </div>
          <div className="space-y-1">
            {lowStockLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 py-2.5">
                  <Skeleton className="w-8 h-8 rounded-md shrink-0" />
                  <Skeleton className="h-4 flex-1" />
                  <Skeleton className="h-5 w-14 rounded-full shrink-0" />
                </div>
              ))
            ) : lowStockData && lowStockData.length > 0 ? (
              lowStockData.map((item, i) => (
                <div key={item.id}>
                  <div className="flex items-center gap-3 py-2.5">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="w-9 h-9 rounded-md object-cover shrink-0 bg-muted"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-md bg-muted flex items-center justify-center shrink-0">
                        <Package className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground truncate">{item.productName}</p>
                      {item.variantInfo && (
                        <p className="text-xs text-muted-foreground truncate">{item.variantInfo}</p>
                      )}
                    </div>
                    <span
                      className={cn(
                        "text-xs font-semibold px-2 py-0.5 rounded-full shrink-0",
                        item.stockQuantity < 5
                          ? "bg-red-100 text-red-600"
                          : "bg-yellow-100 text-yellow-700"
                      )}
                    >
                      {t("dashboard.lowStock.remaining")} {item.stockQuantity}
                    </span>
                  </div>
                  {i < lowStockData.length - 1 && <Separator />}
                </div>
              ))
            ) : (
              <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                {t("dashboard.lowStock.empty")}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
