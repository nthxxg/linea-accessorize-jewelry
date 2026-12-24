import { useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn, formatVND } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import ReturnEvidenceViewer from "@/components/admin/ReturnEvidenceViewer";
import {
  ApproveReturnDialog,
  CancelReturnDialog,
  ProcessRefundDialog,
  RejectReturnDialog,
  type ApprovePayload,
  type RefundPayload,
} from "@/components/admin/ReturnActionDialogs";
import {
  useApproveReturn,
  useCancelReturn,
  useProcessReturnRefund,
  useRejectReturn,
  useReturnRequestDetail,
} from "@/hooks/useAdminQueries";
import type { ReturnStatus, ReturnStatusHistoryItem } from "@/types/api.types";

const STATUS_BADGE: Record<ReturnStatus, string> = {
  PENDING: "bg-amber-100 text-amber-700 border-amber-200",
  APPROVED: "bg-blue-100 text-blue-700 border-blue-200",
  REJECTED: "bg-red-100 text-red-700 border-red-200",
  REFUND_PROCESSING: "bg-purple-100 text-purple-700 border-purple-200",
  COMPLETED: "bg-green-100 text-green-700 border-green-200",
};

function formatDate(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("vi-VN");
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("vi-VN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function userFullName(
  user: ReturnStatusHistoryItem["changedByUser"],
  fallback: string,
): string {
  if (!user) return fallback;
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || fallback;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-background rounded-2xl border border-border p-5 space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>
      <div>{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-3 text-sm py-1.5">
      <div className="text-muted-foreground">{label}</div>
      <div className="col-span-2 font-medium">{children}</div>
    </div>
  );
}

function StatusHistorySection({
  history,
  t,
}: {
  history: ReturnStatusHistoryItem[];
  t: (key: string, opts?: Record<string, unknown>) => string;
}) {
  const [expanded, setExpanded] = useState(false);
  const sorted = useMemo(
    () =>
      [...history].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [history],
  );
  const preview = 3;
  const showToggle = sorted.length > preview;
  const visible = expanded ? sorted : sorted.slice(0, preview);

  if (sorted.length === 0) {
    return (
      <section className="bg-background rounded-2xl border border-border p-5 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          {t("returns.detail.statusHistory.title")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t("returns.detail.statusHistory.empty")}
        </p>
      </section>
    );
  }

  return (
    <section className="bg-background rounded-2xl border border-border p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          {t("returns.detail.statusHistory.title")} ({sorted.length})
        </h2>
        {showToggle && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            {expanded
              ? t("returns.detail.statusHistory.collapse")
              : t("returns.detail.statusHistory.expand")}
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        )}
      </div>
      <ol className="space-y-3">
        {visible.map((entry) => {
          const who = userFullName(
            entry.changedByUser,
            t("returns.detail.statusHistory.system"),
          );
          const fromLabel = entry.fromStatus
            ? t(`returns.status.${entry.fromStatus}`)
            : t("returns.detail.statusHistory.initial");
          const toLabel = t(`returns.status.${entry.toStatus}`);
          return (
            <li
              key={entry.id}
              className="border-l-2 border-border pl-3 py-0.5 text-sm"
            >
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                  {formatDateTime(entry.createdAt)}
                </span>
                <span className="text-foreground">
                  {fromLabel} → <span className="font-medium">{toLabel}</span>
                </span>
                <span className="text-xs text-muted-foreground">— {who}</span>
              </div>
              {entry.note && (
                <p className="text-xs italic text-muted-foreground mt-0.5">
                  {entry.note}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default function AdminReturnRequestDetail() {
  const { t } = useTranslation("admin");
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: returnRequest, isLoading } = useReturnRequestDetail(id);
  const approveMutation = useApproveReturn();
  const rejectMutation = useRejectReturn();
  const refundMutation = useProcessReturnRefund();
  const cancelMutation = useCancelReturn();

  const [dialog, setDialog] = useState<null | "approve" | "reject" | "refund" | "cancel">(null);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!returnRequest || !id) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">{t("returns.detail.notFound")}</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/quan-tri/doi-tra")}>
          <ArrowLeft size={14} className="mr-2" /> {t("returns.detail.backToList")}
        </Button>
      </div>
    );
  }

  const r = returnRequest;
  const customerName = r.user
    ? `${r.user.firstName ?? ""} ${r.user.lastName ?? ""}`.trim() || r.user.email
    : "—";
  const orderTotal = r.order?.finalAmount ?? r.order?.totalAmount ?? 0;
  const maxRefund = r.maxRefund ?? 0;
  const isMutating =
    approveMutation.isPending ||
    rejectMutation.isPending ||
    refundMutation.isPending ||
    cancelMutation.isPending;

  const handleApprove = (payload: ApprovePayload) => {
    approveMutation.mutate(
      { id, payload },
      {
        onSuccess: () => {
          toast.success(t("returns.toast.approveSuccess"));
          setDialog(null);
        },
        onError: () => toast.error(t("returns.toast.error")),
      },
    );
  };

  const handleReject = (notes: string) => {
    rejectMutation.mutate(
      { id, payload: { adminNotes: notes } },
      {
        onSuccess: () => {
          toast.success(t("returns.toast.rejectSuccess"));
          setDialog(null);
        },
        onError: () => toast.error(t("returns.toast.error")),
      },
    );
  };

  const handleRefund = (payload: RefundPayload) => {
    refundMutation.mutate(
      { id, payload },
      {
        onSuccess: () => {
          toast.success(t("returns.toast.refundSuccess"));
          setDialog(null);
        },
        onError: () => toast.error(t("returns.toast.error")),
      },
    );
  };

  const handleCancel = (notes: string) => {
    cancelMutation.mutate(
      { id, payload: { adminNotes: notes } },
      {
        onSuccess: () => {
          toast.success(t("returns.toast.cancelSuccess"));
          setDialog(null);
        },
        onError: () => toast.error(t("returns.toast.error")),
      },
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/quan-tri/doi-tra")}
            className="h-7 -ml-2 text-muted-foreground"
          >
            <ArrowLeft size={14} className="mr-1" />
            {t("returns.detail.backToList")}
          </Button>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold">
              {t("returns.title")} <span className="font-mono text-muted-foreground">#{r.id.slice(0, 8)}</span>
            </h1>
            <Badge variant="outline" className={cn("font-normal", STATUS_BADGE[r.status])}>
              {t(`returns.status.${r.status}`)}
            </Badge>
          </div>
        </div>

        {/* Action buttons — state-machine driven */}
        <div className="flex gap-2 flex-wrap">
          {r.status === "PENDING" && (
            <>
              <Button onClick={() => setDialog("approve")} disabled={isMutating}>
                {t("returns.actions.approve")}
              </Button>
              <Button variant="outline" onClick={() => setDialog("reject")} disabled={isMutating}>
                {t("returns.actions.reject")}
              </Button>
            </>
          )}
          {r.status === "APPROVED" && (
            <>
              <Button onClick={() => setDialog("refund")} disabled={isMutating}>
                {t("returns.actions.refund")}
              </Button>
              <Button variant="outline" onClick={() => setDialog("cancel")} disabled={isMutating}>
                {t("returns.actions.cancel")}
              </Button>
            </>
          )}
          {isMutating && <Loader2 size={18} className="animate-spin text-muted-foreground self-center" />}
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Order info */}
        <Section title={t("returns.detail.orderInfo")}>
          <Field label={t("returns.detail.orderCode")}>
            {r.order ? (
              <Link
                to={`/quan-tri/don-hang/${r.orderId}`}
                className="text-[hsl(var(--brand))] hover:underline"
              >
                {r.order.orderCode}
              </Link>
            ) : "—"}
          </Field>
          <Field label={t("returns.detail.orderTotal")}>{formatVND(orderTotal)}</Field>
          <Field label={t("returns.detail.deliveredAt")}>{formatDate(r.order?.deliveredAt)}</Field>
          {r.order && (
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => navigate(`/quan-tri/don-hang/${r.orderId}`)}
            >
              {t("returns.detail.viewOrder")}
            </Button>
          )}
        </Section>

        {/* Customer */}
        <Section title={t("returns.detail.customerInfo")}>
          <Field label={t("returns.table.customer")}>{customerName}</Field>
          <Field label={t("returns.detail.customerEmail")}>{r.user?.email ?? "—"}</Field>
          <Field label={t("returns.detail.customerPhone")}>{r.order?.recipientPhone ?? "—"}</Field>
        </Section>
      </div>

      {/* Reason */}
      <Section title={t("returns.detail.reason")}>
        <p className="text-sm whitespace-pre-wrap leading-relaxed">{r.reason}</p>
      </Section>

      {/* Evidence */}
      <Section title={t("returns.detail.evidence")}>
        <ReturnEvidenceViewer evidence={r.evidence} />
      </Section>

      {/* Refund summary (chỉ hiển thị khi đã có số tiền/phương thức hoàn) */}
      {((typeof r.refundAmount === "number" && r.refundAmount > 0) || r.refundMethod) && (
        <Section title={t("returns.detail.refundSummary")}>
          {typeof r.refundAmount === "number" && r.refundAmount > 0 && (
            <Field label={t("returns.detail.refundAmount")}>{formatVND(r.refundAmount)}</Field>
          )}
          {r.refundMethod && (
            <Field label={t("returns.detail.refundMethod")}>
              {t(`returns.refundMethod.${r.refundMethod}`, { defaultValue: r.refundMethod })}
            </Field>
          )}
        </Section>
      )}

      {/* Status history timeline */}
      <StatusHistorySection history={r.statusHistory ?? []} t={t} />

      {/* Dialogs */}
      <ApproveReturnDialog
        open={dialog === "approve"}
        onOpenChange={(o) => !o && setDialog(null)}
        defaultRefundAmount={maxRefund}
        maxRefund={maxRefund}
        onSubmit={handleApprove}
        isSubmitting={approveMutation.isPending}
      />
      <RejectReturnDialog
        open={dialog === "reject"}
        onOpenChange={(o) => !o && setDialog(null)}
        onSubmit={handleReject}
        isSubmitting={rejectMutation.isPending}
      />
      <ProcessRefundDialog
        open={dialog === "refund"}
        onOpenChange={(o) => !o && setDialog(null)}
        defaultRefundAmount={Math.min(Number(r.refundAmount ?? maxRefund), maxRefund)}
        maxRefund={maxRefund}
        onSubmit={handleRefund}
        isSubmitting={refundMutation.isPending}
      />
      <CancelReturnDialog
        open={dialog === "cancel"}
        onOpenChange={(o) => !o && setDialog(null)}
        onSubmit={handleCancel}
        isSubmitting={cancelMutation.isPending}
      />
    </div>
  );
}
