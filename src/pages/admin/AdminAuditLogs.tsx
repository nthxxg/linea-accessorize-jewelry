import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Shield, Search, RefreshCw, Download, ChevronDown, Clipboard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Avatar, AvatarFallback, AvatarImage,
} from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuditLogs } from "@/hooks/useAdminQueries";
import type { AuditLog } from "@/services/adminService";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const ACTION_COLORS: Record<string, string> = {
  CREATE: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  UPDATE: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  DELETE: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  LOGIN:  "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  EXPORT: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
};

function getActionType(action: string): string {
  if (action.startsWith("CREATE")) return "CREATE";
  if (action.startsWith("UPDATE")) return "UPDATE";
  if (action.startsWith("DELETE")) return "DELETE";
  if (action === "LOGIN")           return "LOGIN";
  if (action.startsWith("EXPORT"))  return "EXPORT";
  if (action.startsWith("CONFIRM")) return "UPDATE";
  return "UPDATE";
}

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString("vi-VN", {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hour12: false,
  });
}

function relativeTime(iso: string, t: (key: string, opts?: object) => string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffH  = diffMs / 3_600_000;
  if (diffH < 1)   return t("auditLogs.minutesAgo", { count: Math.floor(diffMs / 60000) });
  if (diffH < 24)  return t("auditLogs.hoursAgo",   { count: Math.floor(diffH) });
  return t("auditLogs.daysAgo", { count: Math.floor(diffH / 24) });
}

function describeAction(log: AuditLog & { userRole?: string }): string {
  const verb = log.action.replace(/_/g, " ").toLowerCase();
  return `${verb.charAt(0).toUpperCase() + verb.slice(1)} [${log.entity}${log.entityId ? ` ${log.entityId.slice(0, 8)}` : ""}]`;
}

function initials(name: string): string {
  return name.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();
}

function highlightJson(json: string): string {
  return json
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"([^"]+)":/g, '<span class="text-blue-500 dark:text-blue-400">"$1"</span>:')
    .replace(/: "([^"]*)"/g, ': <span class="text-green-600 dark:text-green-400">"$1"</span>')
    .replace(/: (\d+\.?\d*)/g, ': <span class="text-amber-600 dark:text-amber-400">$1</span>')
    .replace(/: (true|false|null)/g, ': <span class="text-purple-500">$1</span>');
}

const PAGE_SIZE = 20;
const ALL_ACTION_TYPES = ["CREATE", "UPDATE", "DELETE", "LOGIN", "EXPORT"];
const ALL_ENTITY_TYPES = ["Product", "Order", "Customer", "Voucher", "Settings", "Staff"];

// Enriched type that includes backend-provided fields
interface EnrichedAuditLog extends AuditLog {
  userRole?: "admin" | "staff";
  userAvatarUrl?: string;
  ipAddress?: string | null;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminAuditLogs() {
  const { t } = useTranslation("admin");
  const [search,       setSearch]       = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [entityFilter, setEntityFilter] = useState("all");
  const [dateFrom,     setDateFrom]     = useState("");
  const [dateTo,       setDateTo]       = useState("");
  const [expandedId,   setExpandedId]   = useState<string | null>(null);
  const [page,         setPage]         = useState(1);

  // ── API query ───────────────────────────────────────────────────────────────
  const { data: response, isLoading, isFetching, refetch } = useAuditLogs({
    page,
    limit: PAGE_SIZE,
  });

  const logs = (response?.data ?? []) as EnrichedAuditLog[];
  const pagination = response?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const totalEntries = pagination?.total ?? 0;

  // ── Client-side filtering (search, action, entity, date range) ────────────
  const filtered = useMemo(() => {
    return logs.filter(log => {
      if (search) {
        const q = search.toLowerCase();
        if (!log.userName.toLowerCase().includes(q) && !log.action.toLowerCase().includes(q) && !log.entity.toLowerCase().includes(q)) return false;
      }
      if (actionFilter !== "all" && getActionType(log.action) !== actionFilter) return false;
      if (entityFilter !== "all" && log.entity !== entityFilter) return false;
      if (dateFrom) {
        const from = new Date(dateFrom);
        from.setHours(0, 0, 0, 0);
        if (new Date(log.createdAt) < from) return false;
      }
      if (dateTo) {
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        if (new Date(log.createdAt) > to) return false;
      }
      return true;
    });
  }, [logs, search, actionFilter, entityFilter, dateFrom, dateTo]);

  // ── Stats (derived from current page data) ────────────────────────────────
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayCount   = logs.filter(l => new Date(l.createdAt) >= today).length;
  const uniqueUsers  = new Set(logs.map(l => l.userName)).size;
  const deleteCount  = logs.filter(l => getActionType(l.action) === "DELETE").length;

  // ── Handlers ───────────────────────────────────────────────────────────────
  function handleRefresh() {
    refetch();
  }

  function handleExport() {
    const header = "id,userName,userRole,action,entity,entityId,ipAddress,createdAt\n";
    const rows   = logs.map(l =>
      [l.id, l.userName, l.userRole ?? "", l.action, l.entity, l.entityId ?? "", l.ipAddress ?? "", l.createdAt].join(",")
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = "audit-logs.csv"; a.click();
    URL.revokeObjectURL(url);
    toast.success(t("auditLogs.toastExported"));
  }

  function copyJson(details: string | null | undefined) {
    if (!details) return;
    navigator.clipboard.writeText(details).then(() => toast.success(t("auditLogs.toastJsonCopied")));
  }

  function toggleExpand(id: string) {
    setExpandedId(prev => prev === id ? null : id);
  }

  const showLoading = isLoading || isFetching;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-[hsl(var(--brand)/0.12)]">
          <Shield className="h-5 w-5 text-[hsl(var(--brand))]" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">{t("auditLogs.heading")}</h2>
          <p className="text-sm text-muted-foreground">
            {t("auditLogs.description")}
          </p>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: t("auditLogs.kpiTotal"),    value: totalEntries, color: "" },
          { label: t("auditLogs.kpiToday"),    value: todayCount,   color: "" },
          { label: t("auditLogs.kpiUsers"),    value: uniqueUsers,  color: "" },
          { label: t("auditLogs.kpiWarnings"), value: deleteCount,  color: deleteCount > 0 ? "text-red-600 dark:text-red-400" : "" },
        ].map(stat => (
          <div key={stat.label} className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground mb-1">{stat.label}</p>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className={cn("text-2xl font-bold", stat.color || "text-foreground")}>{stat.value}</p>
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
            onChange={e => { setSearch(e.target.value); }}
            placeholder={t("auditLogs.searchPlaceholder")}
            className="pl-8 h-8 text-sm"
          />
        </div>

        <Select value={actionFilter} onValueChange={v => { setActionFilter(v); }}>
          <SelectTrigger className="h-8 text-xs w-[130px]">
            <SelectValue placeholder={t("auditLogs.actionFilterPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">{t("auditLogs.allActions")}</SelectItem>
            <SelectItem value="CREATE" className="text-xs">{t("auditLogs.actionCreate")}</SelectItem>
            <SelectItem value="UPDATE" className="text-xs">{t("auditLogs.actionUpdate")}</SelectItem>
            <SelectItem value="DELETE" className="text-xs">{t("auditLogs.actionDelete")}</SelectItem>
            <SelectItem value="LOGIN" className="text-xs">{t("auditLogs.actionLogin")}</SelectItem>
            <SelectItem value="EXPORT" className="text-xs">{t("auditLogs.actionExport")}</SelectItem>
          </SelectContent>
        </Select>

        <Select value={entityFilter} onValueChange={v => { setEntityFilter(v); }}>
          <SelectTrigger className="h-8 text-xs w-[130px]">
            <SelectValue placeholder={t("auditLogs.entityFilterPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">{t("auditLogs.allEntities")}</SelectItem>
            <SelectItem value="Product" className="text-xs">{t("auditLogs.entityProduct")}</SelectItem>
            <SelectItem value="Order" className="text-xs">{t("auditLogs.entityOrder")}</SelectItem>
            <SelectItem value="Customer" className="text-xs">{t("auditLogs.entityCustomer")}</SelectItem>
            <SelectItem value="Voucher" className="text-xs">{t("auditLogs.entityVoucher")}</SelectItem>
            <SelectItem value="Settings" className="text-xs">{t("auditLogs.entitySettings")}</SelectItem>
            <SelectItem value="Staff" className="text-xs">{t("auditLogs.entityStaff")}</SelectItem>
          </SelectContent>
        </Select>

        <Input
          type="date"
          value={dateFrom}
          onChange={e => { setDateFrom(e.target.value); }}
          className="h-8 text-xs w-[130px]"
          placeholder={t("auditLogs.fromDate")}
        />
        <Input
          type="date"
          value={dateTo}
          onChange={e => { setDateTo(e.target.value); }}
          className="h-8 text-xs w-[130px]"
          placeholder={t("auditLogs.toDate")}
        />

        <Button
          variant="ghost"
          size="sm"
          onClick={handleRefresh}
          className="h-8 text-xs gap-1.5"
          disabled={isFetching}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
          {t("auditLogs.refreshButton")}
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleExport}
          className="h-8 text-xs gap-1.5"
          disabled={isLoading || logs.length === 0}
        >
          <Download className="h-3.5 w-3.5" />
          {t("auditLogs.exportButton")}
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-2xl border shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground whitespace-nowrap">{t("auditLogs.colTime")}</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">{t("auditLogs.colUser")}</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">{t("auditLogs.colAction")}</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">{t("auditLogs.colEntity")}</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground max-w-[200px]">{t("auditLogs.colDescription")}</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">{t("auditLogs.colIpAddress")}</th>
              <th className="px-4 py-3 w-8" />
            </tr>
          </thead>
          <tbody>
            {showLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className={i % 2 === 0 ? "bg-background" : "bg-muted/20"}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <Skeleton className="h-4 w-full" />
                    </td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  {t("auditLogs.empty")}
                </td>
              </tr>
            ) : (
              filtered.flatMap((log, i) => {
                const actionType  = getActionType(log.action);
                const badgeClass  = ACTION_COLORS[actionType] ?? ACTION_COLORS.UPDATE;
                const isExpanded  = expandedId === log.id;
                const rowBg       = i % 2 === 0 ? "bg-background" : "bg-muted/20";

                let prettyJson = "";
                if (log.details) {
                  try { prettyJson = JSON.stringify(JSON.parse(log.details), null, 2); }
                  catch { prettyJson = log.details; }
                }

                const rows = [
                  <tr key={log.id} className={cn(rowBg, "hover:bg-muted/40 transition-colors cursor-pointer")} onClick={() => toggleExpand(log.id)}>
                    {/* Timestamp */}
                    <td className="px-4 py-3 align-top whitespace-nowrap">
                      <span className="font-mono text-xs text-foreground block">{formatTimestamp(log.createdAt)}</span>
                      <span className="text-[11px] text-muted-foreground">{relativeTime(log.createdAt, t)}</span>
                    </td>

                    {/* User */}
                    <td className="px-4 py-3 align-top">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7 flex-shrink-0 ring-1 ring-[hsl(var(--brand)/0.35)] ring-offset-1 ring-offset-background">
                          <AvatarImage src={log.userAvatarUrl ?? undefined} alt={log.userName} />
                          <AvatarFallback
                            className="text-[10px] font-bold"
                            style={{ background: "hsl(var(--brand) / 0.15)", color: "hsl(var(--brand))" }}
                          >
                            {initials(log.userName)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-xs font-semibold text-foreground whitespace-nowrap">{log.userName}</p>
                          {log.userRole && (
                            <Badge
                              className={cn(
                                "border-0 text-[10px] px-1.5 py-0 h-4",
                                log.userRole === "admin"
                                  ? "bg-[hsl(var(--brand)/0.15)] text-[hsl(var(--brand))]"
                                  : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                              )}
                            >
                              {log.userRole === "admin" ? t("auditLogs.roleAdmin") : t("auditLogs.roleStaff")}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Action */}
                    <td className="px-4 py-3 align-top">
                      <Badge className={cn("border-0 text-[11px] px-2 py-0.5 font-semibold", badgeClass)}>
                        {actionType}
                      </Badge>
                      <p className="text-[11px] text-muted-foreground mt-0.5 whitespace-nowrap">
                        {log.action.replace(/_/g, " ").toLowerCase()}
                      </p>
                    </td>

                    {/* Entity */}
                    <td className="px-4 py-3 align-top">
                      <p className="text-xs font-medium text-foreground">{log.entity}</p>
                      {log.entityId && (
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {log.entityId.slice(0, 10)}…
                        </span>
                      )}
                    </td>

                    {/* Description */}
                    <td className="px-4 py-3 align-top max-w-[180px]">
                      <p className="text-xs text-muted-foreground truncate">{describeAction(log)}</p>
                    </td>

                    {/* IP */}
                    <td className="px-4 py-3 align-top">
                      <span className="font-mono text-xs text-muted-foreground">{log.ipAddress ?? "—"}</span>
                    </td>

                    {/* Expand */}
                    <td className="px-3 py-3 align-top" onClick={e => { e.stopPropagation(); toggleExpand(log.id); }}>
                      <Button variant="ghost" size="icon" className="h-6 w-6">
                        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", isExpanded && "rotate-180")} />
                      </Button>
                    </td>
                  </tr>,
                ];

                if (isExpanded && log.details) {
                  rows.push(
                    <tr key={`${log.id}-expanded`} className={rowBg}>
                      <td colSpan={7} className="px-0 py-0">
                        <div className="border-l-4 border-[hsl(var(--brand))] bg-muted/30 dark:bg-muted/10 px-6 py-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-semibold text-foreground">{t("auditLogs.detailsLabel")}</p>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 text-[11px] gap-1.5 text-muted-foreground hover:text-foreground"
                              onClick={e => { e.stopPropagation(); copyJson(log.details); }}
                            >
                              <Clipboard className="h-3 w-3" />
                              {t("auditLogs.copyJson")}
                            </Button>
                          </div>
                          <pre
                            className="text-[11px] font-mono bg-background rounded-lg p-3 overflow-auto max-h-[200px] leading-relaxed"
                            dangerouslySetInnerHTML={{ __html: highlightJson(prettyJson) }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                }

                return rows;
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {t("auditLogs.pagination", { start: totalEntries === 0 ? 0 : (page - 1) * PAGE_SIZE + 1, end: Math.min(page * PAGE_SIZE, totalEntries), total: totalEntries })}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs px-3"
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
          >
            {t("auditLogs.prev")}
          </Button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <Button
              key={p}
              variant={p === page ? "default" : "outline"}
              size="sm"
              className={cn(
                "h-7 w-7 text-xs p-0",
                p === page && "bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] border-[hsl(var(--brand))] hover:bg-[hsl(var(--brand))]/90"
              )}
              onClick={() => setPage(p)}
            >
              {p}
            </Button>
          ))}
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs px-3"
            disabled={page >= totalPages}
            onClick={() => setPage(p => p + 1)}
          >
            {t("auditLogs.next")}
          </Button>
        </div>
      </div>
    </div>
  );
}
