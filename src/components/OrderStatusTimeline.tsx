import Package from "lucide-react/dist/esm/icons/package";
import CheckCircle2 from "lucide-react/dist/esm/icons/check-circle-2";
import Circle from "lucide-react/dist/esm/icons/circle";
import Truck from "lucide-react/dist/esm/icons/truck";
import ClipboardCheck from "lucide-react/dist/esm/icons/clipboard-check";
import PackageCheck from "lucide-react/dist/esm/icons/package-check";
import { cn } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types/api.types";

type TimelineStepKey = "PENDING" | "CONFIRMED" | "PACKAGING" | "SHIPPING" | "DELIVERED";

const TIMELINE_KEYS: TimelineStepKey[] = ["PENDING", "CONFIRMED", "PACKAGING", "SHIPPING", "DELIVERED"];

const STEP_ICONS = [Package, CheckCircle2, PackageCheck, Truck, ClipboardCheck];

const DEFAULT_LABELS: Record<TimelineStepKey, string> = {
  PENDING: "Đã đặt hàng",
  CONFIRMED: "Đã xác nhận",
  PACKAGING: "Đã đóng gói",
  SHIPPING: "Đã gửi đi",
  DELIVERED: "Đã giao",
};

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("vi-VN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getActiveStepIndex(orderStatus: OrderStatus): number {
  if (orderStatus === "CANCELLED" || orderStatus === "RETURN_REQUESTED" || orderStatus === "RETURNED") {
    return -1;
  }
  const idx = TIMELINE_KEYS.indexOf(orderStatus as TimelineStepKey);
  return idx >= 0 ? idx : 0;
}

export interface OrderStatusTimelineProps {
  order: Pick<Order, "orderStatus" | "createdAt" | "updatedAt" | "deliveredAt" | "statusHistory">;
  labels?: Partial<Record<TimelineStepKey, string>>;
  pendingPlaceholder?: string;
  className?: string;
}

/**
 * Shared 5-step order progress timeline. Uses `statusHistory` entries when
 * available (accurate per-step timestamps), falling back to order-level fields:
 * - PENDING → statusHistory entry or `createdAt`
 * - DELIVERED → `deliveredAt` or statusHistory entry
 * - CONFIRMED/PACKAGING/SHIPPING → statusHistory entry for that toStatus
 * Steps without a source render a placeholder.
 * Horizontal on md+, vertical stack on mobile.
 */
export function OrderStatusTimeline({
  order,
  labels,
  pendingPlaceholder = "Chờ xử lý",
  className,
}: OrderStatusTimelineProps) {
  const activeStepIdx = getActiveStepIndex(order.orderStatus);
  const resolvedLabels = { ...DEFAULT_LABELS, ...labels };

  const historyByToStatus = new Map<OrderStatus, string>();
  if (order.statusHistory) {
    for (const entry of order.statusHistory) {
      if (!historyByToStatus.has(entry.toStatus)) {
        historyByToStatus.set(entry.toStatus, entry.createdAt);
      }
    }
  }

  function timestampFor(key: TimelineStepKey, idx: number): string {
    if (idx > activeStepIdx) return "";

    if (key === "DELIVERED" && order.deliveredAt) {
      return formatDateTime(order.deliveredAt);
    }

    const fromHistory = historyByToStatus.get(key);
    if (fromHistory) return formatDateTime(fromHistory);

    if (key === "PENDING") return formatDateTime(order.createdAt);

    if (idx === activeStepIdx) return formatDateTime(order.updatedAt);

    return "";
  }

  return (
    <div className={cn("flex flex-col md:flex-row gap-6 md:gap-0", className)}>
      {TIMELINE_KEYS.map((key, idx) => {
        const Icon = STEP_ICONS[idx] ?? Circle;
        const completed = idx <= activeStepIdx;
        const isActive = idx === activeStepIdx;
        const timestamp = timestampFor(key, idx);

        return (
          <div
            key={key}
            className="flex-1 flex md:flex-col items-center md:items-center gap-4 md:gap-0 relative"
          >
            {idx > 0 && (
              <div
                className={cn(
                  "hidden md:block absolute top-[20px] right-[50%] left-[-50%] h-px",
                  completed ? "bg-[hsl(var(--primary))]" : "bg-border",
                )}
              />
            )}
            {idx > 0 && (
              <div
                className={cn(
                  "md:hidden absolute left-[19px] top-[-24px] w-px h-6",
                  completed ? "bg-[hsl(var(--primary))]" : "bg-border",
                )}
              />
            )}
            <div className="relative shrink-0 z-10">
              {isActive && (
                <span
                  className="absolute inset-0 rounded-full animate-pulse"
                  style={{ boxShadow: "0 0 0 4px hsl(var(--primary)/0.25)" }}
                />
              )}
              <div
                className={cn(
                  "h-10 w-10 rounded-full flex items-center justify-center transition-colors",
                  completed ? "bg-[hsl(var(--primary))]" : "bg-muted border border-border",
                )}
              >
                <Icon
                  size={16}
                  className={completed ? "text-white" : "text-muted-foreground"}
                />
              </div>
            </div>
            <div className="md:mt-2.5 text-left md:text-center min-w-0">
              <p
                className={cn(
                  "text-xs font-medium font-sans",
                  completed ? "text-foreground" : "text-muted-foreground",
                  isActive && "text-[hsl(var(--primary))]",
                )}
              >
                {resolvedLabels[key]}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {completed ? timestamp : pendingPlaceholder}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
