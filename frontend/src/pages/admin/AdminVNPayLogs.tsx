import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useVNPayLogs } from "@/hooks/useAdminQueries";
import type {
  VNPayLog,
  VNPayLogAction,
  VNPayLogEndpoint,
} from "@/services/adminService";

import ShieldCheck from "lucide-react/dist/esm/icons/shield-check";
import Search from "lucide-react/dist/esm/icons/search";
import RefreshCw from "lucide-react/dist/esm/icons/refresh-cw";
import Clipboard from "lucide-react/dist/esm/icons/clipboard";
import Check from "lucide-react/dist/esm/icons/check";
import X from "lucide-react/dist/esm/icons/x";

const PAGE_SIZE = 20;

const ACTION_VALUES: VNPayLogAction[] = [
  "MARKED_PAID",
  "DUPLICATE",
  "AMOUNT_MISMATCH",
  "INVALID_SIGNATURE",
  "ORDER_NOT_FOUND",
  "PAYMENT_FAILED",
  "PAID_AFTER_CANCEL",
  "DISPLAY_ONLY",
];

const ENDPOINT_VALUES: VNPayLogEndpoint[] = ["IPN", "RETURN"];

const ACTION_COLORS: Record<VNPayLogAction, string> = {
  MARKED_PAID:
    "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  DUPLICATE:
    "bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-400",
  AMOUNT_MISMATCH:
    "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  INVALID_SIGNATURE:
    "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  ORDER_NOT_FOUND:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  PAYMENT_FAILED:
    "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  PAID_AFTER_CANCEL:
    "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  DISPLAY_ONLY:
    "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
};

const ENDPOINT_COLORS: Record<VNPayLogEndpoint, string> = {
  IPN: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  RETURN: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400",
};

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString("vi-VN", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

// vnp_Amount is sent ×100. Display the human-readable VND value.
function formatVndAmount(raw: string | null): string {
  if (!raw) return "—";
  const n = Number(raw);
  if (!Number.isFinite(n)) return raw;
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n / 100);
}

function highlightJson(json: string): string {
  return json
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"([^"]+)":/g, '<span class="text-blue-500 dark:text-blue-400">"$1"</span>:')
    .replace(/: "([^"]*)"/g, ': <span class="text-green-600 dark:text-green-400">"$1"</span>')
    .replace(/: (\d+\.?\d*)/g, ': <span class="text-amber-600 dark:text-amber-400">$1</span>')
    .replace(/: (true|false|null)/g, ': <span class="text-purple-500">$1</span>');
}

export default function AdminVNPayLogs() {
  const { t } = useTranslation("admin");
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState<VNPayLogAction | "all">("all");
  const [endpointFilter, setEndpointFilter] = useState<VNPayLogEndpoint | "all">("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<VNPayLog | null>(null);

  const { data: response, isLoading, isFetching, refetch } = useVNPayLogs({
    page,
    limit: PAGE_SIZE,
    action: actionFilter === "all" ? "" : actionFilter,
    endpoint: endpointFilter === "all" ? "" : endpointFilter,
    search: search.trim() || undefined,
  });

  const logs = useMemo<VNPayLog[]>(() => response?.data ?? [], [response?.data]);
  const pagination = response?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const totalEntries = pagination?.total ?? 0;

  const kpis = useMemo(() => {
    const success = logs.filter((l) => l.action === "MARKED_PAID").length;
    const failed = logs.filter((l) => l.action === "PAYMENT_FAILED").length;
    const suspicious = logs.filter(
      (l) =>
        l.action === "AMOUNT_MISMATCH" ||
        l.action === "INVALID_SIGNATURE" ||
        l.action === "PAID_AFTER_CANCEL"
    ).length;
    return { success, failed, suspicious };
  }, [logs]);

  const rawJson = useMemo(() => {
    if (!selected) return "";
    try {
      return JSON.stringify(selected.rawQuery, null, 2);
    } catch {
      return String(selected.rawQuery);
    }
  }, [selected]);

  function copyJson() {
    if (!rawJson) return;
    navigator.clipboard.writeText(rawJson).then(() => {
      toast.success(t("vnpayLogs.toastJsonCopied"));
    });
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleActionChange(value: string) {
    setActionFilter(value as VNPayLogAction | "all");
    setPage(1);
  }

  function handleEndpointChange(value: string) {
    setEndpointFilter(value as VNPayLogEndpoint | "all");
    setPage(1);
  }

  const showLoading = isLoading || isFetching;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-[hsl(var(--brand)/0.12)]">
          <ShieldCheck className="h-5 w-5 text-[hsl(var(--brand))]" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">
            {t("vnpayLogs.heading")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("vnpayLogs.description")}
          </p>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: t("vnpayLogs.kpiTotal"), value: totalEntries, color: "" },
          { label: t("vnpayLogs.kpiSuccess"), value: kpis.success, color: "text-green-600 dark:text-green-400" },
          { label: t("vnpayLogs.kpiFailed"), value: kpis.failed, color: "text-orange-600 dark:text-orange-400" },
          { label: t("vnpayLogs.kpiSuspicious"), value: kpis.suspicious, color: kpis.suspicious > 0 ? "text-red-600 dark:text-red-400" : "" },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground mb-1">{kpi.label}</p>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className={cn("text-2xl font-bold", kpi.color || "text-foreground")}>
                {kpi.value}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={t("vnpayLogs.searchPlaceholder")}
            className="pl-8 h-8 text-sm"
          />
        </div>

        <Select value={actionFilter} onValueChange={handleActionChange}>
          <SelectTrigger className="h-8 text-xs w-[170px]">
            <SelectValue placeholder={t("vnpayLogs.actionFilterPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              {t("vnpayLogs.allActions")}
            </SelectItem>
            {ACTION_VALUES.map((a) => (
              <SelectItem key={a} value={a} className="text-xs">
                {t(`vnpayLogs.action.${a}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={endpointFilter} onValueChange={handleEndpointChange}>
          <SelectTrigger className="h-8 text-xs w-[140px]">
            <SelectValue placeholder={t("vnpayLogs.endpointFilterPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              {t("vnpayLogs.allEndpoints")}
            </SelectItem>
            {ENDPOINT_VALUES.map((e) => (
              <SelectItem key={e} value={e} className="text-xs">
                {t(`vnpayLogs.endpoint.${e}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => refetch()}
          className="h-8 text-xs gap-1.5"
          disabled={isFetching}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
          {t("vnpayLogs.refreshButton")}
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-2xl border shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground whitespace-nowrap">
                {t("vnpayLogs.colTime")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">
                {t("vnpayLogs.colTxnRef")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">
                {t("vnpayLogs.colOrder")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">
                {t("vnpayLogs.colCustomer")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">
                {t("vnpayLogs.colEndpoint")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">
                {t("vnpayLogs.colAction")}
              </th>
              <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground whitespace-nowrap">
                {t("vnpayLogs.colAmount")}
              </th>
              <th className="text-center px-4 py-3 text-xs font-medium text-muted-foreground">
                {t("vnpayLogs.colSignature")}
              </th>
              <th className="text-center px-4 py-3 text-xs font-medium text-muted-foreground">
                {t("vnpayLogs.colResponseCode")}
              </th>
            </tr>
          </thead>
          <tbody>
            {showLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className={i % 2 === 0 ? "bg-background" : "bg-muted/20"}>
                  {Array.from({ length: 9 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <Skeleton className="h-4 w-full" />
                    </td>
                  ))}
                </tr>
              ))
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  {t("vnpayLogs.empty")}
                </td>
              </tr>
            ) : (
              logs.map((log, i) => {
                const rowBg = i % 2 === 0 ? "bg-background" : "bg-muted/20";
                return (
                  <tr
                    key={log.id}
                    className={cn(rowBg, "hover:bg-muted/40 transition-colors cursor-pointer")}
                    onClick={() => setSelected(log)}
                  >
                    <td className="px-4 py-3 align-top whitespace-nowrap">
                      <span className="font-mono text-xs text-foreground">
                        {formatTimestamp(log.createdAt)}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <span className="font-mono text-xs text-foreground">{log.vnpTxnRef}</span>
                      {log.vnpTransactionNo && (
                        <p className="font-mono text-[10px] text-muted-foreground mt-0.5">
                          VNPay: {log.vnpTransactionNo}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top">
                      {log.orderCode ? (
                        <span className="text-xs font-medium text-foreground">{log.orderCode}</span>
                      ) : (
                        <span className="text-xs text-muted-foreground">{t("vnpayLogs.noOrder")}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top">
                      {log.customerName ? (
                        <>
                          <p className="text-xs font-medium text-foreground">{log.customerName}</p>
                          {log.customerEmail && (
                            <p className="text-[10px] text-muted-foreground">{log.customerEmail}</p>
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">{t("vnpayLogs.noCustomer")}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <Badge className={cn("border-0 text-[11px] px-2 py-0.5", ENDPOINT_COLORS[log.endpoint])}>
                        {t(`vnpayLogs.endpoint.${log.endpoint}`)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <Badge className={cn("border-0 text-[11px] px-2 py-0.5 font-semibold", ACTION_COLORS[log.action])}>
                        {t(`vnpayLogs.action.${log.action}`)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      <span className="font-mono text-xs text-foreground">{formatVndAmount(log.vnpAmount)}</span>
                    </td>
                    <td className="px-4 py-3 align-top text-center">
                      {log.signatureValid ? (
                        <Check className="inline h-4 w-4 text-green-600 dark:text-green-400" aria-label={t("vnpayLogs.signatureValid")} />
                      ) : (
                        <X className="inline h-4 w-4 text-red-600 dark:text-red-400" aria-label={t("vnpayLogs.signatureInvalid")} />
                      )}
                    </td>
                    <td className="px-4 py-3 align-top text-center">
                      <span className="font-mono text-xs text-muted-foreground">{log.vnpResponseCode ?? "—"}</span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <AdminPagination
        page={page}
        totalPages={totalPages}
        totalCount={totalEntries}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      {/* Detail Dialog */}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("vnpayLogs.detailsTitle")}</DialogTitle>
            <DialogDescription>
              {selected && formatTimestamp(selected.createdAt)}
            </DialogDescription>
          </DialogHeader>

          {selected && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <DetailField label={t("vnpayLogs.detailsTxnRef")} value={selected.vnpTxnRef} mono />
                <DetailField label={t("vnpayLogs.detailsTransactionNo")} value={selected.vnpTransactionNo} mono />
                <DetailField label={t("vnpayLogs.detailsResponseCode")} value={selected.vnpResponseCode} mono />
                <DetailField label={t("vnpayLogs.detailsAmount")} value={selected.vnpAmount} mono />
                <DetailField label={t("vnpayLogs.detailsRspCode")} value={selected.rspCode} mono />
                <DetailField label={t("vnpayLogs.detailsRspMessage")} value={selected.rspMessage} />
              </div>

              <div className="flex items-center gap-2">
                <Badge className={cn("border-0 text-[11px] px-2 py-0.5", ENDPOINT_COLORS[selected.endpoint])}>
                  {t(`vnpayLogs.endpoint.${selected.endpoint}`)}
                </Badge>
                <Badge className={cn("border-0 text-[11px] px-2 py-0.5 font-semibold", ACTION_COLORS[selected.action])}>
                  {t(`vnpayLogs.action.${selected.action}`)}
                </Badge>
                {selected.signatureValid ? (
                  <Badge className="border-0 text-[11px] px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                    <Check className="inline h-3 w-3 mr-1" />
                    {t("vnpayLogs.signatureValid")}
                  </Badge>
                ) : (
                  <Badge className="border-0 text-[11px] px-2 py-0.5 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                    <X className="inline h-3 w-3 mr-1" />
                    {t("vnpayLogs.signatureInvalid")}
                  </Badge>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-foreground">
                    {t("vnpayLogs.detailsRawQuery")}
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-[11px] gap-1.5 text-muted-foreground hover:text-foreground"
                    onClick={copyJson}
                  >
                    <Clipboard className="h-3 w-3" />
                    {t("vnpayLogs.copyJson")}
                  </Button>
                </div>
                <pre
                  className="text-[11px] font-mono bg-muted/40 rounded-lg p-3 overflow-auto max-h-[300px] leading-relaxed border"
                  dangerouslySetInnerHTML={{ __html: highlightJson(rawJson) }}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DetailField({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string | null;
  mono?: boolean;
}) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-0.5">{label}</p>
      <p className={cn("text-xs text-foreground", mono && "font-mono")}>{value ?? "—"}</p>
    </div>
  );
}
