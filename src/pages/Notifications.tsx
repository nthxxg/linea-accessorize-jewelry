import { useMemo, useState } from "react";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Bell, Package, Tag } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface NotificationItem {
  id: string;
  type: "order" | "promotion" | "system";
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  linkTo?: string;
}

type TabKey = "all" | "unread" | "orders" | "promotions" | "system";

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    type: "order",
    title: "Order Shipped",
    message: "Your order #ORD-2025-001 has been shipped and is on its way. Expected delivery within 3–5 business days.",
    isRead: false,
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    linkTo: "/account/orders/1",
  },
  {
    id: "n2",
    type: "promotion",
    title: "Spring Collection Sale",
    message: "Up to 30% off on all rings and earrings from our Spring 2025 collection. Limited time only!",
    isRead: false,
    createdAt: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
  },
  {
    id: "n3",
    type: "system",
    title: "Profile Updated",
    message: "Your profile information was updated successfully. If you didn't make this change, contact us.",
    isRead: true,
    createdAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
  },
  {
    id: "n4",
    type: "order",
    title: "Order Delivered",
    message: "Your order #ORD-2025-002 (Pantheon Earrings × 1) has been delivered. Enjoy your jewelry!",
    isRead: false,
    createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    linkTo: "/account/orders/2",
  },
  {
    id: "n5",
    type: "promotion",
    title: "Exclusive Member Offer",
    message: "As a valued Linea member, enjoy an exclusive 15% discount on your next purchase with code MEMBER15.",
    isRead: true,
    createdAt: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
  },
  {
    id: "n6",
    type: "system",
    title: "Password Changed",
    message: "Your account password was changed. If this wasn't you, please reset your password immediately.",
    isRead: true,
    createdAt: new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString(),
  },
  {
    id: "n7",
    type: "order",
    title: "Order Confirmed",
    message: "We've received your order #ORD-2025-003 for Eclipse Necklace. We'll notify you when it ships.",
    isRead: false,
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    linkTo: "/account/orders/3",
  },
  {
    id: "n8",
    type: "promotion",
    title: "New Arrival: Halo Collection",
    message: "Discover our newest Halo Collection — timeless pieces inspired by celestial beauty. Shop now.",
    isRead: false,
    createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} minute${mins > 1 ? "s" : ""} ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  if (hours < 48) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const TYPE_CONFIG = {
  order: {
    icon: Package,
    bgClass: "bg-[hsl(var(--gold)/0.15)]",
    color: "hsl(var(--gold))",
  },
  promotion: {
    icon: Tag,
    bgClass: "bg-pink-100",
    color: "#ec4899",
  },
  system: {
    icon: Bell,
    bgClass: "bg-muted",
    color: "hsl(var(--muted-foreground))",
  },
} as const;

const TAB_TYPE_MAP: Record<TabKey, NotificationItem["type"] | null> = {
  all: null,
  unread: null,
  orders: "order",
  promotions: "promotion",
  system: "system",
};

const EMPTY_DESCRIPTIONS: Record<TabKey, string> = {
  all: "You're all caught up!",
  unread: "No unread notifications.",
  orders: "No order notifications yet.",
  promotions: "No promotions available right now.",
  system: "No system notifications.",
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function Notifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>(MOCK_NOTIFICATIONS);
  const [activeTab, setActiveTab] = useState<TabKey>("all");

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const filtered = useMemo(() => {
    if (activeTab === "unread") return notifications.filter((n) => !n.isRead);
    const typeFilter = TAB_TYPE_MAP[activeTab];
    if (typeFilter) return notifications.filter((n) => n.type === typeFilter);
    return notifications;
  }, [notifications, activeTab]);

  function markRead(id: string) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  }

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <Header />

      <main className="max-w-[680px] mx-auto px-6 py-10">
        {/* Page header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-baseline gap-3">
            <h1 className="font-serif text-2xl text-foreground">Notifications</h1>
            {unreadCount > 0 && (
              <Badge
                variant="secondary"
                className="text-xs px-2 py-0.5 font-normal"
              >
                {unreadCount} unread
              </Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={unreadCount === 0}
            onClick={markAllRead}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Mark All as Read
          </Button>
        </div>

        {/* Filter Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as TabKey)}
        >
          <TabsList className="w-full justify-start gap-1 h-auto p-1 bg-muted/50 rounded-xl mb-4">
            {(["all", "unread", "orders", "promotions", "system"] as TabKey[]).map((tab) => (
              <TabsTrigger
                key={tab}
                value={tab}
                className="capitalize rounded-lg px-3 py-1.5 text-sm data-[state=active]:bg-background data-[state=active]:shadow-sm"
              >
                {tab === "all" ? "All" : tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === "unread" && unreadCount > 0 && (
                  <span className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-semibold bg-[hsl(var(--gold))] text-white">
                    {unreadCount}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Notification list or empty state */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <Bell size={48} className="text-muted-foreground mb-4" />
            <p className="font-serif text-lg text-foreground mb-1">No notifications</p>
            <p className="text-sm text-muted-foreground">{EMPTY_DESCRIPTIONS[activeTab]}</p>
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden border border-border">
            {filtered.map((n, i) => {
              const config = TYPE_CONFIG[n.type];
              const Icon = config.icon;
              return (
                <div key={n.id}>
                  <div
                    onClick={() => markRead(n.id)}
                    className={cn(
                      "flex items-start gap-4 px-5 py-4 cursor-pointer transition-colors",
                      n.isRead
                        ? "bg-background hover:bg-muted/40"
                        : "bg-[#FDF8F0] hover:bg-[#FAF3E5]"
                    )}
                  >
                    {/* Icon circle */}
                    <div
                      className={cn(
                        "w-12 h-12 rounded-full flex items-center justify-center shrink-0",
                        config.bgClass
                      )}
                    >
                      <Icon size={20} color={config.color} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p
                        className={cn(
                          "text-sm text-foreground",
                          n.isRead ? "font-normal" : "font-semibold"
                        )}
                      >
                        {n.title}
                      </p>
                      <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
                        {n.message}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1.5">
                        {timeAgo(n.createdAt)}
                      </p>
                    </div>

                    {/* Unread dot */}
                    {!n.isRead && (
                      <div
                        className="w-2 h-2 rounded-full mt-2 shrink-0"
                        style={{ background: "hsl(var(--gold))" }}
                      />
                    )}
                  </div>
                  {i < filtered.length - 1 && <Separator />}
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
