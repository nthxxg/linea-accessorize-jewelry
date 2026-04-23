import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import Bell from "lucide-react/dist/esm/icons/bell";
import Package from "lucide-react/dist/esm/icons/package";
import CheckCheck from "lucide-react/dist/esm/icons/check-check";
import { cn } from "@/lib/utils";
import { useNotifications, useMarkAsRead, useMarkAllAsRead } from "@/hooks/useNotificationQueries";
import type { Notification } from "@/services/notificationService";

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

/** Rewrite legacy notification URLs to current frontend routes */
function normalizeNotificationUrl(url: string): string {
  const legacyPathMatch = url.match(/^\/admin\/don-hang\/(.+)$/);
  if (legacyPathMatch) return `/quan-tri/don-hang/${legacyPathMatch[1]}`;
  const legacyQueryMatch = url.match(/^\/quan-tri\/don-hang\?order=([^&]+)$/);
  if (legacyQueryMatch) return `/quan-tri/don-hang/${legacyQueryMatch[1]}`;
  return url;
}

export default function NotificationDropdown() {
  const navigate = useNavigate();
  const { data: response } = useNotifications();
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();
  const [open, setOpen] = useState(false);

  const notifications = response?.data ?? [];
  const unreadCount = response?.unreadCount ?? 0;
  const recent = notifications.slice(0, 10);

  function handleClickNotification(n: Notification) {
    if (!n.isRead) markAsRead.mutate(n.id);
    setOpen(false);
    if (n.linkUrl) navigate(normalizeNotificationUrl(n.linkUrl));
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="p-2 text-muted-foreground hover:text-foreground transition-colors relative rounded-md hover:bg-muted"
          aria-label="Thông báo"
        >
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold px-1">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[380px] p-0" sideOffset={8}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h3 className="font-semibold text-sm">Thông báo</h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-muted-foreground"
              onClick={() => markAllAsRead.mutate()}
            >
              <CheckCheck size={14} className="mr-1" />
              Đọc tất cả
            </Button>
          )}
        </div>

        {/* Notification list */}
        <ScrollArea className="max-h-[400px]">
          {recent.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
              <Bell size={32} className="mb-2 opacity-30" />
              <p className="text-sm">Không có thông báo nào</p>
            </div>
          ) : (
            <div>
              {recent.map((n) => (
                <button
                  key={n.id}
                  onClick={() => handleClickNotification(n)}
                  className={cn(
                    "w-full text-left px-4 py-3 flex gap-3 hover:bg-muted/50 transition-colors border-b last:border-b-0",
                    !n.isRead && "bg-[hsl(var(--brand)/0.04)]",
                  )}
                >
                  {/* Icon */}
                  <div
                    className={cn(
                      "flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center",
                      !n.isRead ? "bg-[hsl(var(--brand)/0.15)]" : "bg-muted",
                    )}
                  >
                    <Package size={16} style={{ color: !n.isRead ? "hsl(var(--brand))" : "hsl(var(--muted-foreground))" }} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-sm leading-tight line-clamp-1", !n.isRead && "font-semibold")}>
                      {n.title}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                      {n.message}
                    </p>
                    <p className="text-[11px] text-muted-foreground/70 mt-1">
                      {timeAgo(n.createdAt)}
                    </p>
                  </div>

                  {/* Unread indicator */}
                  {!n.isRead && (
                    <div className="flex-shrink-0 mt-2">
                      <span className="w-2 h-2 rounded-full bg-[hsl(var(--brand))] block" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        {recent.length > 0 && (
          <div className="border-t px-4 py-2">
            <Button
              variant="ghost"
              className="w-full text-xs text-muted-foreground h-8"
              onClick={() => { setOpen(false); navigate("/thong-bao"); }}
            >
              Xem tất cả thông báo
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
