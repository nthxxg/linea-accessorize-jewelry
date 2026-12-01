import { useMemo, useState } from "react";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import Bell from "lucide-react/dist/esm/icons/bell";
import Package from "lucide-react/dist/esm/icons/package";
import Tag from "lucide-react/dist/esm/icons/tag";
import { cn } from "@/lib/utils";
import { useNotifications, useMarkAsRead, useMarkAllAsRead } from "@/hooks/useNotificationQueries";
import type { Notification } from "@/services/notificationService";

type TabKey = "all" | "unread" | "orders" | "promotions" | "system";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  if (mins < 1) return "Vừa xong";
  if (mins < 60) return `${mins} phút trước`;
  if (hours < 24) return `${hours} giờ trước`;
  if (hours < 48) return "Hôm qua";
  return new Date(iso).toLocaleDateString("vi-VN", { month: "short", day: "numeric" });
}

const TYPE_CONFIG = {
  order: {
    icon: Package,
    bgClass: "bg-[hsl(var(--brand)/0.15)]",
    color: "hsl(var(--brand))",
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

// Map backend NotificationType → UI category
function uiCategory(type: string): "order" | "promotion" | "system" {
  if (type === "ORDER_STATUS" || type === "NEW_ORDER" || type === "LOW_STOCK") return "order";
  if (type === "PROMOTION") return "promotion";
  return "system";
}

const TAB_CATEGORY_MAP: Record<TabKey, "order" | "promotion" | "system" | null> = {
  all: null,
  unread: null,
  orders: "order",
  promotions: "promotion",
  system: "system",
};

const TAB_LABELS: Record<TabKey, string> = {
  all: "Tất cả",
  unread: "Chưa đọc",
  orders: "Đơn hàng",
  promotions: "Khuyến mãi",
  system: "Hệ thống",
};

const EMPTY_DESCRIPTIONS: Record<TabKey, string> = {
  all: "Bạn đã xem hết rồi!",
  unread: "Không có thông báo chưa đọc.",
  orders: "Chưa có thông báo đơn hàng.",
  promotions: "Hiện không có khuyến mãi nào.",
  system: "Không có thông báo hệ thống.",
};

function NotificationsSkeleton() {
  return (
    <div className="rounded-2xl overflow-hidden border border-border">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i}>
          <div className="flex items-start gap-4 px-5 py-4">
            <Skeleton className="w-12 h-12 rounded-full shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
          {i < 3 && <Separator />}
        </div>
      ))}
    </div>
  );
}

export default function Notifications() {
  const { data: response, isLoading } = useNotifications();
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();
  const [activeTab, setActiveTab] = useState<TabKey>("all");

  const items = response?.data ?? [];
  const unreadCount = response?.unreadCount ?? 0;

  const filtered = useMemo(() => {
    if (activeTab === "unread") return items.filter((n) => !n.isRead);
    const categoryFilter = TAB_CATEGORY_MAP[activeTab];
    if (categoryFilter) return items.filter((n) => uiCategory(n.type) === categoryFilter);
    return items;
  }, [items, activeTab]);

  function handleMarkRead(id: string) {
    markAsRead.mutate(id);
  }

  function handleMarkAllRead() {
    markAllAsRead.mutate();
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <Header />

      <main className="max-w-[680px] mx-auto px-6 py-10">
        {/* Page header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-baseline gap-3">
            <h1 className="font-serif text-2xl text-foreground">Thông báo</h1>
            {unreadCount > 0 && (
              <Badge
                variant="secondary"
                className="text-xs px-2 py-0.5 font-normal"
              >
                {unreadCount} chưa đọc
              </Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={unreadCount === 0}
            onClick={handleMarkAllRead}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Đánh dấu tất cả đã đọc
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
                className="rounded-lg px-3 py-1.5 text-sm data-[state=active]:bg-background data-[state=active]:shadow-sm"
              >
                {TAB_LABELS[tab]}
                {tab === "unread" && unreadCount > 0 && (
                  <span className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-semibold bg-[hsl(var(--brand))] text-white">
                    {unreadCount}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Notification list */}
        {isLoading ? (
          <NotificationsSkeleton />
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <Bell size={48} className="text-muted-foreground mb-4" />
            <p className="font-serif text-lg text-foreground mb-1">Không có thông báo</p>
            <p className="text-sm text-muted-foreground">{EMPTY_DESCRIPTIONS[activeTab]}</p>
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden border border-border">
            {filtered.map((n, i) => {
              const config = TYPE_CONFIG[uiCategory(n.type)];
              const Icon = config.icon;
              return (
                <div key={n.id}>
                  <div
                    onClick={() => !n.isRead && handleMarkRead(n.id)}
                    className={cn(
                      "flex items-start gap-4 px-5 py-4 cursor-pointer transition-colors",
                      n.isRead
                        ? "bg-background hover:bg-muted/40"
                        : "bg-[#FDF8F0] hover:bg-[#FAF3E5]",
                    )}
                  >
                    <div
                      className={cn(
                        "w-12 h-12 rounded-full flex items-center justify-center shrink-0",
                        config.bgClass,
                      )}
                    >
                      <Icon size={20} color={config.color} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p
                        className={cn(
                          "text-sm text-foreground",
                          n.isRead ? "font-normal" : "font-semibold",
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

                    {!n.isRead && (
                      <div
                        className="w-2 h-2 rounded-full mt-2 shrink-0"
                        style={{ background: "hsl(var(--brand))" }}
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
