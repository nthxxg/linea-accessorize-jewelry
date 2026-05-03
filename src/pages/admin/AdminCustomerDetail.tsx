import { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Search,
  ShoppingBag,
  Wallet,
  TrendingUp,
  Clock,
  Lock,
  LockOpen,
  Inbox,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AdminPagination } from "@/components/admin/AdminPagination";
import {
  useAdminUser,
  useUserAnalytics,
  useAdminOrders,
  useUpdateUser,
} from "@/hooks/useAdminQueries";
import { formatVND } from "@/lib/utils";
import type { OrderStatus, User } from "@/types/api.types";

const PAGE_SIZE = 10;

const STATUS_BADGE: Record<OrderStatus, string> = {
  PENDING:          "bg-yellow-100 text-yellow-700 border-yellow-200",
  CONFIRMED:        "bg-blue-100 text-blue-700 border-blue-200",
  PACKAGING:        "bg-indigo-100 text-indigo-700 border-indigo-200",
  SHIPPING:         "bg-purple-100 text-purple-700 border-purple-200",
  DELIVERED:        "bg-green-100 text-green-700 border-green-200",
  CANCELLED:        "bg-red-100 text-red-600 border-red-200",
  RETURN_REQUESTED: "bg-orange-100 text-orange-700 border-orange-200",
  RETURNED:         "bg-gray-100 text-gray-600 border-gray-200",
};

const STATUS_OPTIONS: OrderStatus[] = [
  "PENDING", "CONFIRMED", "PACKAGING", "SHIPPING",
  "DELIVERED", "CANCELLED", "RETURN_REQUESTED", "RETURNED",
];

function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
}

function getInitials(firstName: string, lastName: string) {
  const f = firstName?.[0] ?? "";
  const l = lastName?.[0] ?? "";
  return (f + l).toUpperCase() || "?";
}

function getFullName(user: User) {
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || user.email;
}

function CustomerAvatar({ user, size = 48 }: { user: User; size?: number }) {
  if (user.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={getFullName(user)}
        className="rounded-full shrink-0 object-cover ring-1 ring-[hsl(var(--brand)/0.35)] ring-offset-1 ring-offset-background"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className="rounded-full flex items-center justify-center font-semibold shrink-0 ring-1 ring-[hsl(var(--brand)/0.35)] ring-offset-1 ring-offset-background"
      style={{
        width: size, height: size,
        background: "hsl(var(--brand) / 0.15)",
        color: "hsl(var(--brand))",
        fontSize: size >= 64 ? 22 : size >= 48 ? 16 : 12,
      }}
    >
      {getInitials(user.firstName, user.lastName)}
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  hint,
  loading,
}: {
  icon: typeof ShoppingBag;
  label: string;
  value: string;
  hint?: string;
  loading?: boolean;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
          {loading ? (
            <Skeleton className="h-7 w-28 mt-2" />
          ) : (
            <p className="text-xl font-semibold mt-1 truncate">{value}</p>
          )}
          {hint && !loading && (
            <p className="text-[11px] text-muted-foreground mt-1">{hint}</p>
          )}
        </div>
        <div
          className="shrink-0 rounded-lg p-2"
          style={{ background: "hsl(var(--brand) / 0.12)", color: "hsl(var(--brand))" }}
        >
          <Icon size={18} />
        </div>
      </div>
    </Card>
  );
}

export default function AdminCustomerDetail() {
  const { t } = useTranslation("admin");
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [lockOpen, setLockOpen] = useState(false);

  const { data: user, isLoading: userLoading, isError: userError } = useAdminUser(id);
  const { data: analytics, isLoading: analyticsLoading } = useUserAnalytics(id ?? null);
  const { data: ordersResp, isLoading: ordersLoading } = useAdminOrders({
    userId: id,
    page,
    limit: PAGE_SIZE,
    search: search || undefined,
    status: status === "all" ? undefined : status,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  });

  const updateUser = useUpdateUser();

  const orders = ordersResp?.data ?? [];
  const ordersTotal = ordersResp?.pagination?.total ?? 0;
  const totalPages = ordersResp?.pagination?.totalPages ?? 1;

  const hasActiveFilter = useMemo(
    () => Boolean(search || status !== "all" || dateFrom || dateTo),
    [search, status, dateFrom, dateTo],
  );

  const clearFilters = () => {
    setSearch("");
    setStatus("all");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const onLockToggle = () => {
    if (!user) return;
    updateUser.mutate(
      { id: user.id, payload: { isActive: !user.isActive } },
      { onSuccess: () => setLockOpen(false) },
    );
  };

  // ── Error / Not-found state ─────────────────────────────────────────
  if (userError) {
    return (
      <div className="p-6 space-y-4">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 -ml-2 text-muted-foreground hover:text-foreground"
          onClick={() => navigate("/quan-tri/khach-hang")}
        >
          <ArrowLeft size={14} className="mr-2" /> {t("customers.detail.backToList")}
        </Button>
        <p className="text-sm text-destructive">{t("customers.detail.loadError")}</p>
      </div>
    );
  }

  return (
    <div className="pb-8">
      {/* ── Back link — sits above the sticky header ───────────────────────── */}
      <div className="px-6 pt-4">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 -ml-2 text-muted-foreground hover:text-foreground"
          onClick={() => navigate("/quan-tri/khach-hang")}
        >
          <ArrowLeft size={14} className="mr-2" />
          {t("customers.detail.backToList")}
        </Button>
      </div>

      {/* ── Sticky Header ───────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-30 bg-background border-b border-border">
        <div className="px-6 py-4 flex items-center gap-4">
          <div className="flex-1 min-w-0 flex items-center gap-3">
            {userLoading || !user ? (
              <>
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-3 w-64" />
                </div>
              </>
            ) : (
              <>
                <CustomerAvatar user={user} size={48} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-lg font-semibold truncate">{getFullName(user)}</h1>
                    {user.isActive ? (
                      <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100 text-xs">
                        {t("customers.statusActive")}
                      </Badge>
                    ) : (
                      <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 text-xs">
                        {t("customers.statusLocked")}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                    {user.email}
                    {user.phone ? ` · ${user.phone}` : ""}
                    {" · "}
                    {t("customers.detailRegisteredOn")} {formatDate(user.createdAt)}
                  </p>
                </div>
              </>
            )}
          </div>

          {user && (
            user.isActive ? (
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                onClick={() => setLockOpen(true)}
              >
                <Lock size={14} className="mr-2" /> {t("customers.lockAction")}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 border-green-600 text-green-700 hover:bg-green-50"
                onClick={() => setLockOpen(true)}
              >
                <LockOpen size={14} className="mr-2" /> {t("customers.unlockAction")}
              </Button>
            )
          )}
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* ── KPI Cards ─────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            icon={ShoppingBag}
            label={t("customers.detail.kpiTotalOrders")}
            value={String(analytics?.totalOrders ?? 0)}
            loading={analyticsLoading}
          />
          <KpiCard
            icon={Wallet}
            label={t("customers.detail.kpiTotalSpending")}
            value={formatVND(analytics?.totalSpending ?? 0)}
            hint={t("customers.detail.kpiHintDelivered")}
            loading={analyticsLoading}
          />
          <KpiCard
            icon={TrendingUp}
            label={t("customers.detail.kpiAvgOrderValue")}
            value={formatVND(analytics?.averageOrderValue ?? 0)}
            hint={t("customers.detail.kpiHintDelivered")}
            loading={analyticsLoading}
          />
          <KpiCard
            icon={Clock}
            label={t("customers.detail.kpiLastOrder")}
            value={formatDate(analytics?.lastOrderDate)}
            loading={analyticsLoading}
          />
        </div>

        {/* ── Section title + filter bar ────────────────────────────────────── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-base font-semibold">
              {t("customers.detail.purchaseHistory")}
              {ordersTotal > 0 && (
                <span className="ml-2 text-xs font-normal text-muted-foreground">
                  ({t("customers.detail.ordersTotal", { total: ordersTotal })})
                </span>
              )}
            </h2>
            {hasActiveFilter && (
              <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={clearFilters}>
                <X size={12} className="mr-1" /> {t("customers.detail.clearFilters")}
              </Button>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative w-64">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                size={14}
              />
              <Input
                placeholder={t("customers.detail.searchOrderPlaceholder")}
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9 h-9 text-sm"
              />
            </div>

            <Select
              value={status}
              onValueChange={(v) => { setStatus(v as OrderStatus | "all"); setPage(1); }}
            >
              <SelectTrigger className="h-9 w-44 text-sm">
                <SelectValue placeholder={t("customers.detail.statusFilterPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("customers.detail.statusFilterAll")}</SelectItem>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s} value={s}>{t(`orderStatus.${s}`)}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center gap-2">
              <label className="text-xs text-muted-foreground">
                {t("customers.detail.dateFromLabel")}
              </label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
                className="h-9 w-40 text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-muted-foreground">
                {t("customers.detail.dateToLabel")}
              </label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
                className="h-9 w-40 text-sm"
              />
            </div>
          </div>
        </div>

        {/* ── Orders Table ──────────────────────────────────────────────────── */}
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>{t("customers.detail.colOrderCode")}</TableHead>
                <TableHead>{t("customers.detail.colDate")}</TableHead>
                <TableHead className="text-center">
                  {t("customers.detail.colItems")}
                </TableHead>
                <TableHead className="text-right">
                  {t("customers.detail.colTotal")}
                </TableHead>
                <TableHead>{t("customers.detail.colStatus")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ordersLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell className="text-center">
                      <Skeleton className="h-4 w-8 mx-auto" />
                    </TableCell>
                    <TableCell className="text-right">
                      <Skeleton className="h-4 w-24 ml-auto" />
                    </TableCell>
                    <TableCell><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
                  </TableRow>
                ))
              ) : orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-16">
                    <div className="flex flex-col items-center text-center text-muted-foreground gap-2">
                      <Inbox size={36} className="opacity-40" />
                      <p className="text-sm font-medium text-foreground">
                        {hasActiveFilter
                          ? t("customers.detail.noOrderForFilter")
                          : t("customers.detail.emptyTitle")}
                      </p>
                      {!hasActiveFilter && (
                        <p className="text-xs max-w-sm">
                          {t("customers.detail.emptyDescription")}
                        </p>
                      )}
                      {hasActiveFilter && (
                        <Button variant="outline" size="sm" className="mt-2" onClick={clearFilters}>
                          {t("customers.detail.clearFilters")}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => (
                  <TableRow
                    key={order.id}
                    className="hover:bg-muted/40 cursor-pointer transition-colors"
                    onClick={() => navigate(`/quan-tri/don-hang/${order.id}`)}
                  >
                    <TableCell className="font-medium">
                      #{order.orderCode}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {formatDate(order.createdAt)}
                    </TableCell>
                    <TableCell className="text-center text-sm">
                      {order.items?.length ?? 0}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatVND(order.finalAmount ?? order.totalAmount ?? 0)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-xs ${STATUS_BADGE[order.orderStatus]}`}
                      >
                        {t(`orderStatus.${order.orderStatus}`)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <AdminPagination
            page={page}
            totalPages={totalPages}
            totalCount={ordersTotal}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      </div>

      {/* ── Lock / Unlock Confirm ─────────────────────────────────────────── */}
      <AlertDialog open={lockOpen} onOpenChange={setLockOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {user?.isActive
                ? t("customers.lockDialogTitle")
                : t("customers.unlockDialogTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {user?.isActive ? (
                t("customers.lockDialogDesc")
              ) : (
                <>
                  {t("customers.unlockDialogDescPrefix")}{" "}
                  <span className="font-semibold">{user ? getFullName(user) : ""}</span>.{" "}
                  {t("customers.unlockDialogDescSuffix")}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("customers.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={onLockToggle} disabled={updateUser.isPending}>
              {user?.isActive ? t("customers.lockAction") : t("customers.unlockAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
