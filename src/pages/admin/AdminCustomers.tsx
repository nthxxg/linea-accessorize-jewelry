import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Search, Download, Lock, LockOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAdminUsers, useUpdateUser } from "@/hooks/useAdminQueries";
import type { User } from "@/types/api.types";

const PAGE_SIZE = 15;

// ─── Helpers ─────────────────────────────────────────────────────────────────
const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

const getInitials = (firstName: string, lastName: string) => {
  const f = firstName?.[0] ?? "";
  const l = lastName?.[0] ?? "";
  return (f + l).toUpperCase() || "?";
};

const getFullName = (user: User) =>
  [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || user.email;

function UserAvatar({ user, size = 32 }: { user: User; size?: number }) {
  const isLarge = size >= 64;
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
        fontSize: isLarge ? 22 : 12,
      }}
    >
      {getInitials(user.firstName, user.lastName)}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function AdminCustomers() {
  const { t } = useTranslation("admin");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [lockTarget, setLockTarget] = useState<{ user: User; action: "lock" | "unlock" } | null>(null);

  const isActiveParam = statusFilter === "active" ? true : statusFilter === "locked" ? false : undefined;

  const { data: usersResponse, isLoading } = useAdminUsers({
    page,
    limit: PAGE_SIZE,
    search: search || undefined,
    isActive: isActiveParam,
  });

  const updateUser = useUpdateUser();

  const users = usersResponse?.data ?? [];
  const pagination = usersResponse?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const totalCount = pagination?.total ?? 0;

  // ── Lock / Unlock ───────────────────────────────────────────────────────────
  const confirmLockToggle = () => {
    if (!lockTarget) return;
    const { user, action } = lockTarget;
    const newIsActive = action === "unlock";
    updateUser.mutate(
      { id: user.id, payload: { isActive: newIsActive } },
      {
        onSuccess: () => {
          if (detailUser?.id === user.id) {
            setDetailUser(prev => prev ? { ...prev, isActive: newIsActive } : null);
          }
          setLockTarget(null);
        },
      },
    );
  };

  const openDetail = (u: User) => {
    setDetailUser(u);
  };

  return (
    <div className="p-6 space-y-6">
      {/* ── Toolbar ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("customers.heading")}</h1>
          <Badge variant="secondary" className="text-xs">{totalCount}</Badge>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
            <Input
              placeholder={t("customers.searchPlaceholder")}
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 h-9 text-sm"
            />
          </div>
          <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
            <SelectTrigger className="h-9 w-36 text-sm">
              <SelectValue placeholder={t("customers.statusFilterPlaceholder")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("customers.statusAll")}</SelectItem>
              <SelectItem value="active">{t("customers.statusActive")}</SelectItem>
              <SelectItem value="locked">{t("customers.statusLocked")}</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="h-9 gap-2 text-sm">
            <Download size={14} /> {t("customers.export")}
          </Button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>{t("customers.colCustomer")}</TableHead>
              <TableHead>{t("customers.colPhone")}</TableHead>
              <TableHead>{t("customers.colRole")}</TableHead>
              <TableHead>{t("customers.colRegisteredDate")}</TableHead>
              <TableHead>{t("customers.colStatus")}</TableHead>
              <TableHead className="w-28">{t("customers.colActions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Skeleton className="h-8 w-8 rounded-full" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-3.5 w-32" />
                        <Skeleton className="h-3 w-44" />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><Skeleton className="h-3.5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-3.5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-3.5 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-14 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-7 w-20" /></TableCell>
                </TableRow>
              ))
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-16 text-muted-foreground text-sm">
                  {t("customers.empty")}
                </TableCell>
              </TableRow>
            ) : users.map(user => (
              <TableRow key={user.id} className="hover:bg-muted/30 transition-colors">
                {/* Avatar + Name + Email */}
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <UserAvatar user={user} size={32} />
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground text-sm leading-tight truncate">{getFullName(user)}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                  </div>
                </TableCell>

                {/* Phone */}
                <TableCell className="text-sm text-muted-foreground">
                  {user.phone ?? "—"}
                </TableCell>

                {/* Role */}
                <TableCell className="text-sm text-muted-foreground capitalize">
                  {user.role}
                </TableCell>

                {/* Registered */}
                <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                  {formatDate(user.createdAt)}
                </TableCell>

                {/* Status */}
                <TableCell>
                  {user.isActive
                    ? <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100 text-xs">{t("customers.statusActive")}</Badge>
                    : <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 text-xs">{t("customers.statusLocked")}</Badge>
                  }
                </TableCell>

                {/* Actions */}
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline" size="sm"
                      className="h-7 px-2.5 text-xs"
                      onClick={() => openDetail(user)}
                    >
                      {t("customers.viewAction")}
                    </Button>
                    <Button
                      variant="ghost" size="icon"
                      className="h-7 w-7"
                      title={user.isActive ? t("customers.lockAction") : t("customers.unlockAction")}
                      onClick={() => setLockTarget({ user, action: user.isActive ? "lock" : "unlock" })}
                    >
                      {user.isActive
                        ? <Lock size={13} className="text-muted-foreground" />
                        : <LockOpen size={13} style={{ color: "hsl(var(--brand))" }} />
                      }
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {t("customers.pagination", { start: ((page - 1) * PAGE_SIZE) + 1, total: totalCount })}
          </span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)} className="h-8 w-8 p-0">‹</Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <Button
                key={p} variant={p === page ? "default" : "outline"} size="sm"
                onClick={() => setPage(p)}
                className="h-8 w-8 p-0 text-xs"
                style={p === page ? { background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))", border: "none" } : {}}
              >
                {p}
              </Button>
            ))}
            <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="h-8 w-8 p-0">›</Button>
          </div>
        </div>
      )}

      {/* ── Customer Detail Dialog ── */}
      <Dialog open={!!detailUser} onOpenChange={open => !open && setDetailUser(null)}>
        <DialogContent className="max-w-[600px] max-h-[85vh] overflow-hidden flex flex-col">
          {detailUser && (
            <>
              <DialogHeader>
                {/* Header: avatar + name + email + meta */}
                <div className="flex items-start gap-4 pb-2">
                  <UserAvatar user={detailUser} size={64} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <DialogTitle className="text-lg font-semibold">{getFullName(detailUser)}</DialogTitle>
                      {detailUser.isActive
                        ? <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100 text-xs">{t("customers.statusActive")}</Badge>
                        : <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 text-xs">{t("customers.statusLocked")}</Badge>
                      }
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{detailUser.email}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {t("customers.detailRegisteredOn")} {formatDate(detailUser.createdAt)}
                    </p>
                  </div>
                </div>
              </DialogHeader>

              {/* Detail Fields */}
              <div className="flex-1 overflow-y-auto mt-3 pr-1 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-muted/40 p-3">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">{t("customers.detailUsername")}</Label>
                    <p className="text-sm font-medium mt-1">{detailUser.username || "—"}</p>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-3">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">{t("customers.detailPhone")}</Label>
                    <p className="text-sm font-medium mt-1">{detailUser.phone ?? "—"}</p>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-3">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">{t("customers.detailRole")}</Label>
                    <p className="text-sm font-medium mt-1 capitalize">{detailUser.role}</p>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-3">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">{t("customers.detailStatus")}</Label>
                    <p className="text-sm font-medium mt-1">{detailUser.isActive ? t("customers.statusActive") : t("customers.statusLocked")}</p>
                  </div>
                </div>
              </div>

              {/* Footer: Lock/Unlock */}
              <DialogFooter className="pt-3 border-t border-border mt-3">
                {detailUser.isActive ? (
                  <Button
                    variant="outline"
                    className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                    onClick={() => setLockTarget({ user: detailUser, action: "lock" })}
                  >
                    <Lock size={14} className="mr-2" /> {t("customers.lockAction")}
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="border-green-600 text-green-700 hover:bg-green-50"
                    onClick={() => setLockTarget({ user: detailUser, action: "unlock" })}
                  >
                    <LockOpen size={14} className="mr-2" /> {t("customers.unlockAction")}
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Lock / Unlock AlertDialog ── */}
      <AlertDialog open={!!lockTarget} onOpenChange={open => !open && setLockTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {lockTarget?.action === "lock" ? t("customers.lockDialogTitle") : t("customers.unlockDialogTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {lockTarget?.action === "lock"
                ? t("customers.lockDialogDesc")
                : `${t("customers.unlockDialogDescPrefix")} ${lockTarget ? getFullName(lockTarget.user) : ""}. ${t("customers.unlockDialogDescSuffix")}`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("customers.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmLockToggle}
              disabled={updateUser.isPending}
              className={lockTarget?.action === "lock"
                ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                : "bg-green-600 text-white hover:bg-green-700"
              }
            >
              {updateUser.isPending
                ? "..."
                : lockTarget?.action === "lock" ? t("customers.lockAction") : t("customers.unlockAction")
              }
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
