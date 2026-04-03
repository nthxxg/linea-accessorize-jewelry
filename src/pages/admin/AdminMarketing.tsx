import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Megaphone,
  Search,
  MoreHorizontal,
  Tag,
  Image,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Eye,
  EyeOff,
  BarChart2,
  Users,
} from "lucide-react";
import { cn, formatVND } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  useAdminBanners,
  useAdminVouchers,
  useDeleteBanner,
  useUpdateBanner,
  useDeleteVoucher,
  useUpdateVoucher,
} from "@/hooks/useAdminQueries";
import type { Banner } from "@/services/adminService";
import type { Voucher } from "@/types/api.types";

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "short", year: "numeric" });
}

// ─── Unified campaign item derived from Banner | Voucher ───────────────────────

interface CampaignItem {
  id: string;
  name: string;
  kind: "banner" | "voucher";
  isActive: boolean;
  detail: string;
  date: string;
  raw: Banner | Voucher;
}

// These converter functions are defined inside the component to access t()

// ─── KPI Skeleton ──────────────────────────────────────────────────────────────

function KpiSkeleton() {
  return (
    <Card className="rounded-2xl shadow-sm border border-border">
      <CardContent className="p-5 space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-3 w-32" />
      </CardContent>
    </Card>
  );
}

// ─── Table Skeleton ────────────────────────────────────────────────────────────

function TableSkeleton() {
  return (
    <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
      <div className="divide-y divide-border">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-4 w-32 ml-auto" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-6 w-6 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function AdminMarketing() {
  const { t } = useTranslation("admin");

  function bannerToCampaign(b: Banner): CampaignItem {
    return {
      id: `banner-${b.id}`,
      name: b.title,
      kind: "banner",
      isActive: b.isActive,
      detail: b.subtitle ?? (b.linkUrl ? t("marketing.bannerDetailLink", { url: b.linkUrl }) : t("marketing.bannerDetailNoSubtitle")),
      date: b.startDate ?? "",
      raw: b,
    };
  }

  function voucherToCampaign(v: Voucher): CampaignItem {
    const typeLabel = v.type === "PERCENTAGE"
      ? t("marketing.voucherDetailPercent", { value: v.value })
      : v.type === "FREE_SHIPPING"
        ? t("marketing.voucherDetailFreeShipping")
        : t("marketing.voucherDetailFixed", { value: formatVND(v.value) });
    return {
      id: `voucher-${v.id}`,
      name: v.code,
      kind: "voucher",
      isActive: v.isActive,
      detail: typeLabel + (v.minOrderValue ? t("marketing.voucherDetailMinOrder", { value: formatVND(v.minOrderValue) }) : ""),
      date: v.validFrom,
      raw: v,
    };
  }

  const { data: banners, isLoading: bannersLoading } = useAdminBanners();
  const { data: vouchersData, isLoading: vouchersLoading } = useAdminVouchers();
  const deleteBanner = useDeleteBanner();
  const updateBanner = useUpdateBanner();
  const deleteVoucher = useDeleteVoucher();
  const updateVoucher = useUpdateVoucher();

  const vouchers = vouchersData?.data ?? [];
  const isLoading = bannersLoading || vouchersLoading;

  // Combine banners + vouchers into a unified list
  const allCampaigns = useMemo(() => {
    const items: CampaignItem[] = [];
    if (banners) banners.forEach((b) => items.push(bannerToCampaign(b)));
    vouchers.forEach((v) => items.push(voucherToCampaign(v)));
    // Sort by date descending
    items.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    return items;
  }, [banners, vouchers]);

  // ── Filters & pagination
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;

  const [deleteTarget, setDeleteTarget] = useState<CampaignItem | null>(null);

  const filtered = useMemo(() => {
    let list = allCampaigns;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((c) => c.name.toLowerCase().includes(q) || c.detail.toLowerCase().includes(q));
    }
    if (kindFilter !== "all") list = list.filter((c) => c.kind === kindFilter);
    if (statusFilter === "active") list = list.filter((c) => c.isActive);
    if (statusFilter === "inactive") list = list.filter((c) => !c.isActive);
    return list;
  }, [allCampaigns, search, kindFilter, statusFilter]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  // ── KPI data
  const totalBanners = banners?.length ?? 0;
  const activeBanners = banners?.filter((b) => b.isActive).length ?? 0;
  const totalVouchers = vouchers.length;
  const activeVouchers = vouchers.filter((v) => v.isActive).length;
  const totalUsed = vouchers.reduce((sum, v) => sum + v.usedCount, 0);

  // ── Actions
  const handleToggleActive = (item: CampaignItem) => {
    if (item.kind === "banner") {
      const b = item.raw as Banner;
      updateBanner.mutate(
        { id: b.id, payload: { isActive: !b.isActive } },
        { onSuccess: () => toast.success(b.isActive ? t("marketing.toastBannerDeactivated") : t("marketing.toastBannerActivated")) },
      );
    } else {
      const v = item.raw as Voucher;
      updateVoucher.mutate(
        { id: v.id, payload: { isActive: !v.isActive } },
        { onSuccess: () => toast.success(v.isActive ? t("marketing.toastVoucherDeactivated") : t("marketing.toastVoucherActivated")) },
      );
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === "banner") {
      const b = deleteTarget.raw as Banner;
      deleteBanner.mutate(b.id, { onSuccess: () => toast.success(t("marketing.toastBannerDeleted")) });
    } else {
      const v = deleteTarget.raw as Voucher;
      deleteVoucher.mutate(v.id, { onSuccess: () => toast.success(t("marketing.toastVoucherDeleted")) });
    }
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      {/* Page heading */}
      <div className="flex items-center gap-2.5">
        <Megaphone size={22} className="shrink-0" style={{ color: "hsl(var(--brand))" }} />
        <h2 className="font-bold text-xl text-foreground">{t("marketing.heading")}</h2>
      </div>

      {/* KPI Cards */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <KpiSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="rounded-2xl shadow-sm border border-border">
            <CardContent className="p-5 space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Image size={12} /> {t("marketing.kpiBanner")}
              </p>
              <p className="text-2xl font-bold text-foreground">{totalBanners}</p>
              <p className="text-xs text-muted-foreground">{activeBanners} {t("marketing.kpiActiveLabel")}</p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl shadow-sm border border-border">
            <CardContent className="p-5 space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Tag size={12} /> {t("marketing.kpiVoucher")}
              </p>
              <p className="text-2xl font-bold text-foreground">{totalVouchers}</p>
              <p className="text-xs text-muted-foreground">{activeVouchers} {t("marketing.kpiActiveLabel")}</p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl shadow-sm border border-border">
            <CardContent className="p-5 space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <BarChart2 size={12} /> {t("marketing.kpiTotalUsed")}
              </p>
              <p className="text-2xl font-bold text-foreground">{totalUsed.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">{t("marketing.kpiTotalUsedSub")}</p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl shadow-sm border border-border">
            <CardContent className="p-5 space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Users size={12} /> {t("marketing.kpiRunning")}
              </p>
              <p className="text-2xl font-bold text-foreground">{activeBanners + activeVouchers}</p>
              <p className="text-xs text-muted-foreground">{t("marketing.kpiRunningSub")}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48 max-w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={t("marketing.searchPlaceholder")}
            className="pl-8 h-9 rounded-none text-sm"
          />
        </div>
        <Select value={kindFilter} onValueChange={(v) => { setKindFilter(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-36 rounded-none text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("marketing.filterAllTypes")}</SelectItem>
            <SelectItem value="banner">{t("marketing.filterBanner")}</SelectItem>
            <SelectItem value="voucher">{t("marketing.filterVoucher")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-36 rounded-none text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("marketing.filterAllStatuses")}</SelectItem>
            <SelectItem value="active">{t("marketing.filterActive")}</SelectItem>
            <SelectItem value="inactive">{t("marketing.filterInactive")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {isLoading ? (
        <TableSkeleton />
      ) : (
        <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
          {paginated.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Megaphone size={40} className="text-muted-foreground/40" strokeWidth={1.5} />
              <p className="text-base font-medium text-muted-foreground">{t("marketing.emptyHeading")}</p>
              <p className="text-sm text-muted-foreground">{t("marketing.emptyDesc")}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border">
                  <tr className="text-left">
                    {[t("marketing.colName"), t("marketing.colType"), t("marketing.colStatus"), t("marketing.colDetails"), t("marketing.colDate"), ""].map((h) => (
                      <th key={h} className="py-3 px-4 text-xs font-medium text-muted-foreground whitespace-nowrap first:pl-5 last:pr-5">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginated.map((c) => (
                    <tr key={c.id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-3 pl-5 pr-4">
                        <p className="font-medium text-foreground text-sm">{c.name}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border",
                            c.kind === "banner"
                              ? "bg-purple-100 text-purple-700 border-purple-200"
                              : "bg-blue-100 text-blue-700 border-blue-200"
                          )}
                        >
                          {c.kind === "banner" ? <Image size={10} /> : <Tag size={10} />}
                          {c.kind === "banner" ? t("marketing.typeBanner") : t("marketing.typeVoucher")}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={cn(
                            "inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border",
                            c.isActive
                              ? "bg-green-100 text-green-700 border-green-200"
                              : "bg-gray-100 text-gray-600 border-gray-200"
                          )}
                        >
                          {c.isActive ? t("marketing.statusActive") : t("marketing.statusInactive")}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground max-w-xs truncate">
                        {c.detail}
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(c.date)}
                      </td>
                      <td className="py-3 pr-5 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="p-1.5 text-muted-foreground hover:text-foreground transition-colors rounded hover:bg-muted">
                              <MoreHorizontal size={15} />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem
                              onClick={() => handleToggleActive(c)}
                              className="gap-2 text-sm cursor-pointer"
                            >
                              {c.isActive ? <EyeOff size={13} /> : <Eye size={13} />}
                              {c.isActive ? t("marketing.actionDeactivate") : t("marketing.actionActivate")}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeleteTarget(c)}
                              className="gap-2 text-sm cursor-pointer text-destructive focus:text-destructive"
                            >
                              <Trash2 size={13} /> {t("marketing.actionDelete")}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-border">
              <p className="text-xs text-muted-foreground">
                {t("marketing.pagination", { start: (page - 1) * PER_PAGE + 1, end: Math.min(page * PER_PAGE, filtered.length), total: filtered.length })}
              </p>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="h-7 px-2 rounded-none text-xs gap-1">
                  <ChevronLeft size={12} /> {t("marketing.prev")}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="h-7 px-2 rounded-none text-xs gap-1">
                  {t("marketing.next")} <ChevronRight size={12} />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">{t("marketing.deleteDialogTitle", { kind: deleteTarget?.kind === "banner" ? t("marketing.typeBanner") : t("marketing.typeVoucher") })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("marketing.deleteDialogDesc", { name: deleteTarget?.name ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light">{t("marketing.deleteCancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="rounded-none gap-1.5 bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              <Trash2 size={13} /> {t("marketing.deleteConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
