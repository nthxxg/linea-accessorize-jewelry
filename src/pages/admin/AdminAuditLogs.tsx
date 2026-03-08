import { useState, useMemo } from "react";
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
  Avatar, AvatarFallback,
} from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuditLog {
  id: string;
  userId: string | null;
  userName: string;
  userRole: "admin" | "staff";
  userAvatarUrl?: string;
  action: string;
  entity: string;
  entityId: string | null;
  details: string | null; // JSON string
  ipAddress: string | null;
  createdAt: string; // ISO date
}

// ─── Mock data ────────────────────────────────────────────────────────────────

function daysAgo(d: number, h = 0, m = 0): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - d);
  dt.setHours(h, m, 0, 0);
  return dt.toISOString();
}

const MOCK_LOGS: AuditLog[] = [
  {
    id: "log01", userId: "u1", userName: "Minh Tran", userRole: "admin",
    action: "CREATE_PRODUCT", entity: "Product", entityId: "clz8abc123",
    details: JSON.stringify({ productId: "clz8abc123", changes: { name: { from: null, to: "Gold Pearl Necklace" }, price: { from: null, to: 1350000 } } }),
    ipAddress: "192.168.1.101", createdAt: daysAgo(0, 14, 32),
  },
  {
    id: "log02", userId: "u2", userName: "Linh Nguyen", userRole: "admin",
    action: "UPDATE_PRODUCT", entity: "Product", entityId: "clz8abc456",
    details: JSON.stringify({ productId: "clz8abc456", changes: { name: { from: "Gold Ring", to: "18K Gold Ring" }, price: { from: 1200000, to: 1350000 } } }),
    ipAddress: "192.168.1.102", createdAt: daysAgo(0, 12, 10),
  },
  {
    id: "log03", userId: "u3", userName: "Hoa Le", userRole: "staff",
    action: "CONFIRM_ORDER", entity: "Order", entityId: "ord-2026-0312",
    details: JSON.stringify({ orderId: "ord-2026-0312", status: { from: "PENDING", to: "CONFIRMED" }, total: 2450000 }),
    ipAddress: "192.168.1.103", createdAt: daysAgo(0, 10, 5),
  },
  {
    id: "log04", userId: "u1", userName: "Minh Tran", userRole: "admin",
    action: "DELETE_PRODUCT", entity: "Product", entityId: "clz8def789",
    details: JSON.stringify({ productId: "clz8def789", name: "Discontinued Brooch", reason: "Removed from catalog" }),
    ipAddress: "192.168.1.101", createdAt: daysAgo(0, 9, 48),
  },
  {
    id: "log05", userId: "u4", userName: "Nam Pham", userRole: "staff",
    action: "LOGIN", entity: "Staff", entityId: "u4",
    details: JSON.stringify({ method: "email_password", browser: "Chrome 122", os: "Windows 11" }),
    ipAddress: "192.168.1.105", createdAt: daysAgo(0, 8, 0),
  },
  {
    id: "log06", userId: "u2", userName: "Linh Nguyen", userRole: "admin",
    action: "EXPORT_REPORT", entity: "Settings", entityId: null,
    details: JSON.stringify({ reportType: "sales_summary", dateRange: { from: "2026-02-01", to: "2026-02-28" }, format: "CSV" }),
    ipAddress: "192.168.1.102", createdAt: daysAgo(0, 7, 20),
  },
  {
    id: "log07", userId: "u3", userName: "Hoa Le", userRole: "staff",
    action: "UPDATE_ORDER", entity: "Order", entityId: "ord-2026-0309",
    details: JSON.stringify({ orderId: "ord-2026-0309", status: { from: "CONFIRMED", to: "SHIPPED" }, trackingNumber: "VN123456789" }),
    ipAddress: "192.168.1.103", createdAt: daysAgo(1, 16, 45),
  },
  {
    id: "log08", userId: "u1", userName: "Minh Tran", userRole: "admin",
    action: "CREATE_VOUCHER", entity: "Voucher", entityId: "vch-SPRING26",
    details: JSON.stringify({ code: "SPRING26", discount: "15%", validUntil: "2026-04-30", usageLimit: 200 }),
    ipAddress: "192.168.1.101", createdAt: daysAgo(1, 15, 0),
  },
  {
    id: "log09", userId: "u4", userName: "Nam Pham", userRole: "staff",
    action: "UPDATE_CUSTOMER", entity: "Customer", entityId: "cus-xk9z21",
    details: JSON.stringify({ customerId: "cus-xk9z21", changes: { email: { from: "old@email.com", to: "new@email.com" } } }),
    ipAddress: "192.168.1.105", createdAt: daysAgo(1, 11, 30),
  },
  {
    id: "log10", userId: "u2", userName: "Linh Nguyen", userRole: "admin",
    action: "UPDATE_SETTINGS", entity: "Settings", entityId: null,
    details: JSON.stringify({ section: "payment", changes: { stripeMode: { from: "test", to: "live" } } }),
    ipAddress: "192.168.1.102", createdAt: daysAgo(2, 10, 15),
  },
  {
    id: "log11", userId: "u1", userName: "Minh Tran", userRole: "admin",
    action: "DELETE_VOUCHER", entity: "Voucher", entityId: "vch-EXPIRED",
    details: JSON.stringify({ code: "EXPIRED", reason: "Campaign ended" }),
    ipAddress: "192.168.1.101", createdAt: daysAgo(2, 9, 0),
  },
  {
    id: "log12", userId: "u3", userName: "Hoa Le", userRole: "staff",
    action: "LOGIN", entity: "Staff", entityId: "u3",
    details: JSON.stringify({ method: "email_password", browser: "Safari 17", os: "macOS 14" }),
    ipAddress: "192.168.1.103", createdAt: daysAgo(2, 8, 0),
  },
  {
    id: "log13", userId: "u4", userName: "Nam Pham", userRole: "staff",
    action: "CREATE_PRODUCT", entity: "Product", entityId: "clz8ghi012",
    details: JSON.stringify({ productId: "clz8ghi012", name: "Diamond Stud Earrings", category: "Earrings", price: 3200000 }),
    ipAddress: "192.168.1.105", createdAt: daysAgo(3, 14, 0),
  },
  {
    id: "log14", userId: "u2", userName: "Linh Nguyen", userRole: "admin",
    action: "DELETE_CUSTOMER", entity: "Customer", entityId: "cus-spam001",
    details: JSON.stringify({ customerId: "cus-spam001", reason: "Fraudulent account", ordersDeleted: 0 }),
    ipAddress: "192.168.1.102", createdAt: daysAgo(3, 11, 30),
  },
  {
    id: "log15", userId: "u1", userName: "Minh Tran", userRole: "admin",
    action: "EXPORT_REPORT", entity: "Settings", entityId: null,
    details: JSON.stringify({ reportType: "inventory", format: "XLSX", totalRows: 847 }),
    ipAddress: "192.168.1.101", createdAt: daysAgo(3, 10, 0),
  },
  {
    id: "log16", userId: "u3", userName: "Hoa Le", userRole: "staff",
    action: "UPDATE_ORDER", entity: "Order", entityId: "ord-2026-0295",
    details: JSON.stringify({ orderId: "ord-2026-0295", status: { from: "SHIPPED", to: "DELIVERED" } }),
    ipAddress: "192.168.1.103", createdAt: daysAgo(4, 15, 20),
  },
  {
    id: "log17", userId: "u2", userName: "Linh Nguyen", userRole: "admin",
    action: "CREATE_PRODUCT", entity: "Product", entityId: "clz8jkl345",
    details: JSON.stringify({ productId: "clz8jkl345", name: "Rose Gold Bracelet", category: "Bracelets", price: 890000 }),
    ipAddress: "192.168.1.102", createdAt: daysAgo(4, 13, 0),
  },
  {
    id: "log18", userId: "u4", userName: "Nam Pham", userRole: "staff",
    action: "UPDATE_CUSTOMER", entity: "Customer", entityId: "cus-vip001",
    details: JSON.stringify({ customerId: "cus-vip001", changes: { tier: { from: "regular", to: "vip" } } }),
    ipAddress: "192.168.1.105", createdAt: daysAgo(5, 11, 0),
  },
  {
    id: "log19", userId: "u1", userName: "Minh Tran", userRole: "admin",
    action: "UPDATE_SETTINGS", entity: "Settings", entityId: null,
    details: JSON.stringify({ section: "shipping", changes: { globalFreeThreshold: { from: 500000, to: 800000 } } }),
    ipAddress: "192.168.1.101", createdAt: daysAgo(6, 16, 30),
  },
  {
    id: "log20", userId: "u3", userName: "Hoa Le", userRole: "staff",
    action: "LOGIN", entity: "Staff", entityId: "u3",
    details: JSON.stringify({ method: "email_password", browser: "Firefox 124", os: "Ubuntu 22.04" }),
    ipAddress: "192.168.1.103", createdAt: daysAgo(6, 8, 0),
  },
];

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
  return new Date(iso).toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hour12: false,
  });
}

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffH  = diffMs / 3_600_000;
  if (diffH < 1)   return `${Math.floor(diffMs / 60000)} min ago`;
  if (diffH < 24)  return `${Math.floor(diffH)} hours ago`;
  return `${Math.floor(diffH / 24)} days ago`;
}

function describeAction(log: AuditLog): string {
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

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminAuditLogs() {
  const [search,       setSearch]       = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [entityFilter, setEntityFilter] = useState("all");
  const [dateFrom,     setDateFrom]     = useState("");
  const [dateTo,       setDateTo]       = useState("");
  const [expandedId,   setExpandedId]   = useState<string | null>(null);
  const [refreshing,   setRefreshing]   = useState(false);
  const [page,         setPage]         = useState(1);

  // ── Filtering ──────────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return MOCK_LOGS.filter(log => {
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
  }, [search, actionFilter, entityFilter, dateFrom, dateTo]);

  const totalPages   = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated    = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayCount   = MOCK_LOGS.filter(l => new Date(l.createdAt) >= today).length;
  const uniqueUsers  = new Set(MOCK_LOGS.map(l => l.userName)).size;
  const deleteCount  = MOCK_LOGS.filter(l => getActionType(l.action) === "DELETE").length;

  // ── Handlers ───────────────────────────────────────────────────────────────
  function handleRefresh() {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }

  function handleExport() {
    const header = "id,userName,userRole,action,entity,entityId,ipAddress,createdAt\n";
    const rows   = MOCK_LOGS.map(l =>
      [l.id, l.userName, l.userRole, l.action, l.entity, l.entityId ?? "", l.ipAddress ?? "", l.createdAt].join(",")
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = "audit-logs.csv"; a.click();
    URL.revokeObjectURL(url);
    toast.success("Logs exported successfully");
  }

  function copyJson(details: string | null) {
    if (!details) return;
    navigator.clipboard.writeText(details).then(() => toast.success("JSON copied to clipboard"));
  }

  function toggleExpand(id: string) {
    setExpandedId(prev => prev === id ? null : id);
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-[hsl(var(--gold)/0.12)]">
          <Shield className="h-5 w-5 text-[hsl(var(--gold))]" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">Audit Logs</h2>
          <p className="text-sm text-muted-foreground">
            Track all administrative actions for accountability and debugging
          </p>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Actions", value: MOCK_LOGS.length, color: "" },
          { label: "Today",         value: todayCount,       color: "" },
          { label: "Unique Users",  value: uniqueUsers,      color: "" },
          { label: "Alerts",        value: deleteCount,      color: deleteCount > 0 ? "text-red-600 dark:text-red-400" : "" },
        ].map(stat => (
          <div key={stat.label} className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground mb-1">{stat.label}</p>
            <p className={cn("text-2xl font-bold", stat.color || "text-foreground")}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by user or action..."
            className="pl-8 h-8 text-sm"
          />
        </div>

        <Select value={actionFilter} onValueChange={v => { setActionFilter(v); setPage(1); }}>
          <SelectTrigger className="h-8 text-xs w-[130px]">
            <SelectValue placeholder="Action type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">All Actions</SelectItem>
            {ALL_ACTION_TYPES.map(a => (
              <SelectItem key={a} value={a} className="text-xs">{a}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={entityFilter} onValueChange={v => { setEntityFilter(v); setPage(1); }}>
          <SelectTrigger className="h-8 text-xs w-[130px]">
            <SelectValue placeholder="Entity type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">All Entities</SelectItem>
            {ALL_ENTITY_TYPES.map(e => (
              <SelectItem key={e} value={e} className="text-xs">{e}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          type="date"
          value={dateFrom}
          onChange={e => { setDateFrom(e.target.value); setPage(1); }}
          className="h-8 text-xs w-[130px]"
          placeholder="From"
        />
        <Input
          type="date"
          value={dateTo}
          onChange={e => { setDateTo(e.target.value); setPage(1); }}
          className="h-8 text-xs w-[130px]"
          placeholder="To"
        />

        <Button
          variant="ghost"
          size="sm"
          onClick={handleRefresh}
          className="h-8 text-xs gap-1.5"
          disabled={refreshing}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
          Refresh
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleExport}
          className="h-8 text-xs gap-1.5"
        >
          <Download className="h-3.5 w-3.5" />
          Export Logs
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-2xl border shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground whitespace-nowrap">Timestamp</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">User</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Action</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Entity</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground max-w-[200px]">Description</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">IP Address</th>
              <th className="px-4 py-3 w-8" />
            </tr>
          </thead>
          <tbody>
            {refreshing ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className={i % 2 === 0 ? "bg-background" : "bg-muted/20"}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <Skeleton className="h-4 w-full" />
                    </td>
                  ))}
                </tr>
              ))
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No audit logs match your filters
                </td>
              </tr>
            ) : (
              paginated.flatMap((log, i) => {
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
                      <span className="text-[11px] text-muted-foreground">{relativeTime(log.createdAt)}</span>
                    </td>

                    {/* User */}
                    <td className="px-4 py-3 align-top">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7 flex-shrink-0">
                          <AvatarFallback
                            className="text-[10px] font-bold"
                            style={{ background: "hsl(var(--gold) / 0.15)", color: "hsl(var(--gold))" }}
                          >
                            {initials(log.userName)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-xs font-semibold text-foreground whitespace-nowrap">{log.userName}</p>
                          <Badge
                            className={cn(
                              "border-0 text-[10px] px-1.5 py-0 h-4",
                              log.userRole === "admin"
                                ? "bg-[hsl(var(--gold)/0.15)] text-[hsl(var(--gold))]"
                                : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                            )}
                          >
                            {log.userRole === "admin" ? "Admin" : "Staff"}
                          </Badge>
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
                        <div className="border-l-4 border-[hsl(var(--gold))] bg-muted/30 dark:bg-muted/10 px-6 py-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-semibold text-foreground">Details</p>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 text-[11px] gap-1.5 text-muted-foreground hover:text-foreground"
                              onClick={e => { e.stopPropagation(); copyJson(log.details); }}
                            >
                              <Clipboard className="h-3 w-3" />
                              Copy JSON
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
          Showing {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} entries
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs px-3"
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
          >
            Previous
          </Button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <Button
              key={p}
              variant={p === page ? "default" : "outline"}
              size="sm"
              className={cn(
                "h-7 w-7 text-xs p-0",
                p === page && "bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))] border-[hsl(var(--gold))] hover:bg-[hsl(var(--gold))]/90"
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
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
