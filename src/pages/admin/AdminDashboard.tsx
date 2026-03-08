import {
  Package,
  ShoppingBag,
  Users,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Stat cards ───────────────────────────────────────────────────────────────

const STATS = [
  {
    label: "Total Revenue",
    value: "₫ 284,500,000",
    change: "+12.5%",
    up: true,
    icon: TrendingUp,
  },
  {
    label: "Total Orders",
    value: "1,284",
    change: "+8.2%",
    up: true,
    icon: ShoppingBag,
  },
  {
    label: "Active Products",
    value: "342",
    change: "+3.1%",
    up: true,
    icon: Package,
  },
  {
    label: "Total Customers",
    value: "5,631",
    change: "-1.4%",
    up: false,
    icon: Users,
  },
];

// ─── Recent orders ────────────────────────────────────────────────────────────

const RECENT_ORDERS = [
  { id: "ORD-2025-041", customer: "Nguyễn Thị Lan", items: 2, total: "₫ 5,700,000", status: "Shipped" },
  { id: "ORD-2025-040", customer: "Trần Minh Châu", items: 1, total: "₫ 2,850,000", status: "Processing" },
  { id: "ORD-2025-039", customer: "Lê Thùy Linh", items: 3, total: "₫ 9,100,000", status: "Delivered" },
  { id: "ORD-2025-038", customer: "Phạm Hà Phương", items: 1, total: "₫ 4,200,000", status: "Delivered" },
  { id: "ORD-2025-037", customer: "Vũ Bích Ngọc", items: 2, total: "₫ 6,300,000", status: "Cancelled" },
];

const STATUS_STYLES: Record<string, string> = {
  Shipped: "bg-blue-100 text-blue-700",
  Processing: "bg-yellow-100 text-yellow-700",
  Delivered: "bg-green-100 text-green-700",
  Cancelled: "bg-red-100 text-red-700",
};

// ─── Top products ─────────────────────────────────────────────────────────────

const TOP_PRODUCTS = [
  { name: "Pantheon Earrings", sold: 48, revenue: "₫ 136,800,000" },
  { name: "Eclipse Necklace", sold: 35, revenue: "₫ 147,000,000" },
  { name: "Halo Ring", sold: 29, revenue: "₫ 82,650,000" },
  { name: "Shadowline Bracelet", sold: 22, revenue: "₫ 49,500,000" },
  { name: "Lintel Pendant", sold: 18, revenue: "₫ 54,000,000" },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h2 className="font-serif text-xl text-foreground">Welcome back</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Here's what's happening with Linea today.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {STATS.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-background rounded-2xl p-5 shadow-sm border border-border"
            >
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ background: "hsl(var(--gold) / 0.12)" }}
                >
                  <Icon size={18} style={{ color: "hsl(var(--gold))" }} />
                </div>
              </div>
              <p className="text-xl font-semibold text-foreground">{stat.value}</p>
              <div className="flex items-center gap-1 mt-1.5">
                {stat.up ? (
                  <ArrowUpRight size={14} className="text-green-500" />
                ) : (
                  <ArrowDownRight size={14} className="text-red-400" />
                )}
                <span
                  className={cn(
                    "text-xs font-medium",
                    stat.up ? "text-green-500" : "text-red-400"
                  )}
                >
                  {stat.change}
                </span>
                <span className="text-xs text-muted-foreground">vs last month</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Recent Orders */}
        <div className="xl:col-span-2 bg-background rounded-2xl p-5 shadow-sm border border-border">
          <h3 className="font-semibold text-sm text-foreground mb-4">Recent Orders</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground border-b border-border">
                  <th className="pb-2 font-medium">Order</th>
                  <th className="pb-2 font-medium">Customer</th>
                  <th className="pb-2 font-medium text-center">Items</th>
                  <th className="pb-2 font-medium text-right">Total</th>
                  <th className="pb-2 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {RECENT_ORDERS.map((order) => (
                  <tr key={order.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 font-mono text-xs text-muted-foreground">
                      {order.id}
                    </td>
                    <td className="py-3 text-foreground">{order.customer}</td>
                    <td className="py-3 text-center text-muted-foreground">
                      {order.items}
                    </td>
                    <td className="py-3 text-right font-medium text-foreground">
                      {order.total}
                    </td>
                    <td className="py-3 text-right">
                      <span
                        className={cn(
                          "inline-block px-2 py-0.5 rounded-full text-xs font-medium",
                          STATUS_STYLES[order.status]
                        )}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-background rounded-2xl p-5 shadow-sm border border-border">
          <h3 className="font-semibold text-sm text-foreground mb-4">Top Products</h3>
          <div className="space-y-3">
            {TOP_PRODUCTS.map((product, i) => (
              <div key={product.name} className="flex items-center gap-3">
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                  style={{
                    background: "hsl(var(--gold) / 0.12)",
                    color: "hsl(var(--gold))",
                  }}
                >
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {product.name}
                  </p>
                  <p className="text-xs text-muted-foreground">{product.sold} sold</p>
                </div>
                <p className="text-xs font-medium text-foreground shrink-0">
                  {product.revenue}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
