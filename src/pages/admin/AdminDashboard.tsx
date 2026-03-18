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

const STATUS_CONFIG: Record<
  string,
  { label: string; className: string }
> = {
  PENDING:          { label: "Pending",   className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  CONFIRMED:        { label: "Confirmed", className: "bg-blue-100 text-blue-700 border-blue-200" },
  PACKAGING:        { label: "Packaging", className: "bg-indigo-100 text-indigo-700 border-indigo-200" },
  SHIPPING:         { label: "Shipping",  className: "bg-purple-100 text-purple-700 border-purple-200" },
  DELIVERED:        { label: "Delivered", className: "bg-green-100 text-green-700 border-green-200" },
  CANCELLED:        { label: "Cancelled", className: "bg-red-100 text-red-700 border-red-200" },
  RETURN_REQUESTED: { label: "Return Req.", className: "bg-orange-100 text-orange-700 border-orange-200" },
  RETURNED:         { label: "Returned",  className: "bg-gray-100 text-gray-700 border-gray-200" },
};

const PERIOD_TO_RANGE: Record<string, string> = {
  "7": "7d",
  "30": "30d",
  "90": "90d",
};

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
  trend?: number;
  icon: React.ElementType;
  iconColor?: string;
  iconBg?: string;
}

function KpiCard({ label, value, trend, icon: Icon, iconColor, iconBg }: KpiCardProps) {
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
          <span className="text-xs text-muted-foreground">vs last month</span>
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
      date: new Date(point.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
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
              label="Total Revenue"
              value={formatVND(dashboard.totalRevenue ?? 0)}
              trend={dashboard.revenueGrowth}
              icon={TrendingUp}
              iconColor="#16a34a"
              iconBg="#16a34a1f"
            />
            <KpiCard
              label="Total Orders"
              value={(dashboard.totalOrders ?? 0).toLocaleString("en-US")}
              trend={dashboard.orderGrowth}
              icon={ShoppingBag}
              iconColor="#0d9488"
              iconBg="#0d94881f"
            />
            <KpiCard
              label="Total Customers"
              value={(dashboard.totalCustomers ?? 0).toLocaleString("en-US")}
              icon={Users}
              iconColor="#635bff"
              iconBg="#635bff1f"
            />
            <KpiCard
              label="Total Products"
              value={(dashboard.totalProducts ?? 0).toLocaleString("en-US")}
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
            No revenue data available
          </div>
        )}
      </div>

      {/* ── Bottom row ── */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        {/* Recent Orders — 60% */}
        <div className="xl:col-span-3 bg-background rounded-2xl p-5 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm text-foreground">Recent Orders</h3>
            <Link
              to="/dashboard/orders"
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
                    const s = STATUS_CONFIG[order.orderStatus] ?? { label: order.orderStatus, className: "bg-gray-100 text-gray-700 border-gray-200" };
                    return (
                      <tr key={order.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 font-mono text-xs text-muted-foreground">{order.orderCode}</td>
                        <td className="py-3 text-foreground text-xs">{order.recipientName}</td>
                        <td className="py-3 text-xs text-muted-foreground hidden sm:table-cell">
                          {new Date(order.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </td>
                        <td className="py-3 text-right text-xs font-medium text-foreground whitespace-nowrap">
                          {formatVND(order.finalAmount ?? 0)}
                        </td>
                        <td className="py-3 text-right">
                          <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border", s.className)}>
                            {s.label}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            to="/dashboard/orders"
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
                      No orders yet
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
            <h3 className="font-semibold text-sm text-foreground">Low Stock Alerts</h3>
            <Link
              to="/dashboard/inventory"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              View All →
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
                    <img
                      src={item.imageUrl ?? "/placeholder.svg"}
                      alt={item.productName}
                      className="w-8 h-8 rounded-md object-cover shrink-0 bg-muted"
                    />
                    <p className="text-sm text-foreground flex-1 min-w-0 truncate">{item.productName}</p>
                    <span
                      className={cn(
                        "text-xs font-semibold px-2 py-0.5 rounded-full shrink-0",
                        item.stockQuantity < 5
                          ? "bg-red-100 text-red-600"
                          : "bg-yellow-100 text-yellow-700"
                      )}
                    >
                      {item.stockQuantity} left
                    </span>
                  </div>
                  {i < lowStockData.length - 1 && <Separator />}
                </div>
              ))
            ) : (
              <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                No low stock items
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
