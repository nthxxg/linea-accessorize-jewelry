import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { useReturnRequests } from "@/hooks/useAdminQueries";
import type { ReturnStatus } from "@/types/api.types";

type TabValue = "all" | ReturnStatus;

const STATUS_BADGE: Record<ReturnStatus, string> = {
  PENDING: "bg-amber-100 text-amber-700 border-amber-200",
  APPROVED: "bg-blue-100 text-blue-700 border-blue-200",
  REJECTED: "bg-red-100 text-red-700 border-red-200",
  REFUND_PROCESSING: "bg-purple-100 text-purple-700 border-purple-200",
  COMPLETED: "bg-green-100 text-green-700 border-green-200",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PER_PAGE = 15;

export default function AdminReturnRequests() {
  const { t } = useTranslation("admin");
  const navigate = useNavigate();

  const TABS: { value: TabValue; label: string }[] = [
    { value: "all", label: t("returns.tabs.all") },
    { value: "PENDING", label: t("returns.tabs.pending") },
    { value: "APPROVED", label: t("returns.tabs.approved") },
    { value: "REJECTED", label: t("returns.tabs.rejected") },
    { value: "COMPLETED", label: t("returns.tabs.completed") },
  ];

  const [activeTab, setActiveTab] = useState<TabValue>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const queryParams = useMemo(() => ({
    page,
    limit: PER_PAGE,
    ...(activeTab !== "all" && { status: activeTab }),
    ...(search.trim() && { search: search.trim() }),
  }), [page, activeTab, search]);

  const { data: response, isLoading } = useReturnRequests(queryParams);
  const items = response?.data ?? [];
  const pagination = response?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const totalCount = pagination?.total ?? 0;

  const handleTabChange = (tab: TabValue) => {
    setActiveTab(tab);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold">{t("returns.title")}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{t("returns.subtitle")}</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 border-b border-border overflow-x-auto">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => handleTabChange(tab.value)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2.5 text-sm whitespace-nowrap border-b-2 transition-colors shrink-0",
                isActive
                  ? "border-[hsl(var(--brand))] text-foreground font-medium"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-xl">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={t("returns.searchPlaceholder")}
            className="pl-8 h-9 rounded-none text-sm"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border">
              <tr className="text-left">
                <th className="px-5 py-3.5 text-xs font-medium text-muted-foreground">{t("returns.table.code")}</th>
                <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground">{t("returns.table.orderCode")}</th>
                <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground hidden md:table-cell">{t("returns.table.customer")}</th>
                <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground hidden lg:table-cell">{t("returns.table.reason")}</th>
                <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground">{t("returns.table.status")}</th>
                <th className="px-4 py-3.5 text-xs font-medium text-muted-foreground hidden md:table-cell">{t("returns.table.createdAt")}</th>
                <th className="px-5 py-3.5 text-xs font-medium text-muted-foreground text-right">{t("returns.table.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading && Array.from({ length: 6 }).map((_, i) => (
                <tr key={i}>
                  <td className="px-5 py-3"><Skeleton className="h-4 w-20" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-28" /></td>
                  <td className="px-4 py-3 hidden md:table-cell"><Skeleton className="h-4 w-32" /></td>
                  <td className="px-4 py-3 hidden lg:table-cell"><Skeleton className="h-4 w-56" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-5 w-20" /></td>
                  <td className="px-4 py-3 hidden md:table-cell"><Skeleton className="h-4 w-24" /></td>
                  <td className="px-5 py-3 text-right"><Skeleton className="h-7 w-16 ml-auto" /></td>
                </tr>
              ))}

              {!isLoading && items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-muted-foreground">
                    {t("returns.table.empty")}
                  </td>
                </tr>
              )}

              {!isLoading && items.map((r) => {
                const customerName = r.user
                  ? `${r.user.firstName ?? ""} ${r.user.lastName ?? ""}`.trim() || r.user.email
                  : "—";
                return (
                  <tr
                    key={r.id}
                    onClick={() => navigate(`/quan-tri/doi-tra/${r.id}`)}
                    className="cursor-pointer hover:bg-muted/40 transition-colors"
                  >
                    <td className="px-5 py-3 font-mono text-xs">{r.id.slice(0, 8)}</td>
                    <td className="px-4 py-3">{r.order?.orderCode ?? "—"}</td>
                    <td className="px-4 py-3 hidden md:table-cell">{customerName}</td>
                    <td className="px-4 py-3 hidden lg:table-cell max-w-md truncate">{r.reason}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={cn("font-normal", STATUS_BADGE[r.status])}>
                        {t(`returns.status.${r.status}`)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{formatDate(r.createdAt)}</td>
                    <td className="px-5 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => { e.stopPropagation(); navigate(`/quan-tri/doi-tra/${r.id}`); }}
                      >
                        {t("returns.table.view")}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <AdminPagination
        page={page}
        totalPages={totalPages}
        totalCount={totalCount}
        pageSize={PER_PAGE}
        onPageChange={setPage}
      />
    </div>
  );
}
