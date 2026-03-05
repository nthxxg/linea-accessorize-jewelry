import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ── Types ────────────────────────────────────────────────────────────────────
interface AccountUser {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  memberSince: string;
  totalOrders: number;
  wishlistCount: number;
}

interface RecentOrder {
  id: string;
  orderNumber: string;
  date: string;
  status: "pending" | "confirmed" | "shipping" | "delivered" | "cancelled";
  total: number;
  itemCount: number;
}

// ── Mock data ────────────────────────────────────────────────────────────────
const MOCK_USER: AccountUser = {
  id: "u-001",
  fullName: "Sophia Laurent",
  email: "sophia.laurent@email.com",
  avatarUrl: undefined,
  memberSince: "2023-03-15",
  totalOrders: 12,
  wishlistCount: 5,
};

const MOCK_ORDERS: RecentOrder[] = [
  {
    id: "o-001",
    orderNumber: "LNJ-20240301",
    date: "2024-03-01",
    status: "delivered",
    total: 348.0,
    itemCount: 2,
  },
  {
    id: "o-002",
    orderNumber: "LNJ-20240218",
    date: "2024-02-18",
    status: "shipping",
    total: 179.0,
    itemCount: 1,
  },
  {
    id: "o-003",
    orderNumber: "LNJ-20240105",
    date: "2024-01-05",
    status: "pending",
    total: 520.0,
    itemCount: 3,
  },
];

// ── Helpers ──────────────────────────────────────────────────────────────────
function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatMemberSince(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
  });
}

function StatusBadge({ status }: { status: RecentOrder["status"] }) {
  const map: Record<RecentOrder["status"], { label: string; className: string }> = {
    pending: {
      label: "Pending",
      className: "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50",
    },
    confirmed: {
      label: "Confirmed",
      className: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50",
    },
    shipping: {
      label: "Shipping",
      className: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50",
    },
    delivered: {
      label: "Delivered",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50",
    },
    cancelled: {
      label: "Cancelled",
      className: "bg-red-50 text-red-700 border-red-200 hover:bg-red-50",
    },
  };
  const { label, className } = map[status];
  return (
    <Badge variant="outline" className={cn("text-xs font-medium", className)}>
      {label}
    </Badge>
  );
}

// ── Order skeleton row ───────────────────────────────────────────────────────
function OrderSkeleton() {
  return (
    <div className="flex items-center justify-between py-4">
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-24" />
      </div>
      <div className="flex items-center gap-4">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-20" />
      </div>
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────
export default function AccountDashboard() {
  const user = MOCK_USER;
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<RecentOrder[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      setOrders(MOCK_ORDERS);
      setLoading(false);
    }, 1500);
    return () => clearTimeout(t);
  }, []);

  const goldRing =
    "ring-2 ring-offset-2 ring-[hsl(var(--gold))]";

  return (
    <div className="px-10 py-10 max-w-4xl">
      {/* ── Welcome header ── */}
      <div className="flex items-center gap-4 mb-10">
        <Avatar className={cn("h-12 w-12", goldRing)}>
          {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.fullName} />}
          <AvatarFallback
            className="font-serif text-base font-semibold"
            style={{
              background: "hsl(var(--gold)/0.12)",
              color: "hsl(var(--gold))",
            }}
          >
            {getInitials(user.fullName)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="font-serif text-2xl text-foreground leading-tight">
            Welcome back, {user.fullName.split(" ")[0]}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{user.email}</p>
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        {/* Total Orders */}
        <Card className="rounded-2xl border-border shadow-sm hover:shadow-md transition-shadow duration-200 cursor-default">
          <CardHeader className="pb-1 pt-5 px-5">
            <CardTitle className="text-xs font-sans font-medium tracking-widest uppercase text-muted-foreground">
              Total Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <p className="font-serif text-3xl text-foreground">{user.totalOrders}</p>
            <p className="text-xs text-muted-foreground mt-1">orders placed</p>
          </CardContent>
        </Card>

        {/* Wishlist */}
        <Card className="rounded-2xl border-border shadow-sm hover:shadow-md transition-shadow duration-200 cursor-default">
          <CardHeader className="pb-1 pt-5 px-5">
            <CardTitle className="text-xs font-sans font-medium tracking-widest uppercase text-muted-foreground">
              Wishlist
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <p className="font-serif text-3xl text-foreground">{user.wishlistCount}</p>
            <p className="text-xs text-muted-foreground mt-1">saved items</p>
          </CardContent>
        </Card>

        {/* Member Since */}
        <Card className="rounded-2xl border-border shadow-sm hover:shadow-md transition-shadow duration-200 cursor-default">
          <CardHeader className="pb-1 pt-5 px-5">
            <CardTitle className="text-xs font-sans font-medium tracking-widest uppercase text-muted-foreground">
              Member Since
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <p className="font-serif text-2xl text-foreground leading-tight">
              {formatMemberSince(user.memberSince)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">loyalty member</p>
          </CardContent>
        </Card>
      </div>

      {/* ── Recent Orders ── */}
      <Card className="rounded-2xl border-border shadow-sm">
        <CardHeader className="px-6 pt-6 pb-0">
          <div className="flex items-center justify-between">
            <CardTitle className="font-serif text-lg text-foreground font-normal">
              Recent Orders
            </CardTitle>
            {!loading && orders.length > 0 && (
              <Link
                to="/account/orders"
                className="text-xs font-sans text-muted-foreground underline-offset-4 hover:underline hover:text-foreground transition-colors"
              >
                View all
              </Link>
            )}
          </div>
          <Separator className="mt-4" />
        </CardHeader>

        <CardContent className="px-6 pb-6">
          {/* Skeleton state */}
          {loading && (
            <div className="divide-y divide-border">
              {[1, 2, 3].map((i) => (
                <OrderSkeleton key={i} />
              ))}
            </div>
          )}

          {/* Empty state */}
          {!loading && orders.length === 0 && (
            <div className="flex flex-col items-center py-14 gap-4 text-center">
              <div
                className="h-16 w-16 rounded-full flex items-center justify-center"
                style={{ background: "hsl(var(--gold)/0.1)" }}
              >
                <ShoppingBag size={28} style={{ color: "hsl(var(--gold))" }} />
              </div>
              <p className="font-serif text-base text-foreground">You have no orders yet</p>
              <p className="text-sm text-muted-foreground max-w-xs">
                Discover our curated collections and place your first order.
              </p>
              <Button
                asChild
                className="mt-2 rounded-full px-8 font-sans text-sm"
                style={{
                  background: "hsl(var(--gold))",
                  color: "hsl(var(--gold-foreground))",
                }}
              >
                <Link to="/category/all">Shop Now</Link>
              </Button>
            </div>
          )}

          {/* Orders list */}
          {!loading && orders.length > 0 && (
            <div className="divide-y divide-border">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between py-4 gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-sans font-medium text-foreground truncate">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDate(order.date)} &middot; {order.itemCount}{" "}
                      {order.itemCount === 1 ? "item" : "items"}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <StatusBadge status={order.status} />
                    <p className="text-sm font-sans text-foreground w-16 text-right">
                      ${order.total.toFixed(2)}
                    </p>
                    <Link
                      to={`/account/orders/${order.id}`}
                      className="text-xs font-sans underline-offset-4 hover:underline transition-colors shrink-0"
                      style={{ color: "hsl(var(--gold))" }}
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
