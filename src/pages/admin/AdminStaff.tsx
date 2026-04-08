import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Search, Plus, ChevronLeft, ChevronRight,
  MoreHorizontal, Pencil, UserX, UserCheck,
  ChevronDown, ChevronUp, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminUsers, useCreateUser, useUpdateUser } from "@/hooks/useAdminQueries";
import { toast } from "sonner";
import { getErrorMessage } from "@/services/apiClient";
import type { User } from "@/types/api.types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function relativeTime(iso: string | undefined, t: (key: string, opts?: object) => string): string {
  if (!iso) return "\u2014";
  const diff = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins < 2)   return t('staff.justNow');
  if (mins < 60)  return t('staff.minutesAgo', { count: mins });
  if (hours < 24) return t('staff.hoursAgo', { count: hours });
  if (days === 1) return t('staff.yesterday');
  return t('staff.daysAgo', { count: days });
}

function initials(name: string) {
  return name.split(" ").slice(-2).map(w => w[0]).join("").toUpperCase();
}

function fullName(user: User) {
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || user.email;
}

function computeStrength(pw: string): 0 | 1 | 2 | 3 | 4 {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8)            score++;
  if (/[A-Z]/.test(pw))         score++;
  if (/[0-9]/.test(pw))         score++;
  if (/[^A-Za-z0-9]/.test(pw))  score++;
  return score as 0 | 1 | 2 | 3 | 4;
}

const STRENGTH_LABEL_KEYS = ["", "passwordWeak", "passwordMedium", "passwordGood", "passwordStrong"];
const STRENGTH_COLOR = [
  "",
  "bg-destructive",
  "bg-orange-400",
  "bg-yellow-400",
  "bg-green-500",
];

const EMPTY_FORM = {
  fFirstName: "", fLastName: "", fUsername: "", fEmail: "", fPassword: "",
  fRole: "STAFF" as "ADMIN" | "STAFF",
  fIsActive: true,
};

const PAGE_SIZE = 10;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FormErrors = Partial<Record<"fFirstName" | "fLastName" | "fUsername" | "fEmail" | "fPassword", string>>;

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminStaff() {
  const { t } = useTranslation("admin");
  const [search, setSearch]             = useState("");
  const [roleFilter, setRoleFilter]     = useState<"all" | "ADMIN" | "STAFF">("all");
  const [page, setPage]                 = useState(1);
  const [dialogOpen, setDialogOpen]     = useState(false);
  const [editingStaff, setEditingStaff] = useState<User | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null);
  const [permOpen, setPermOpen]         = useState(false);
  const [form, setForm]                 = useState(EMPTY_FORM);
  const [errors, setErrors]             = useState<FormErrors>({});
  const [touched, setTouched]           = useState<Set<string>>(new Set());

  const strength = computeStrength(form.fPassword);

  // ── Validation ──────────────────────────────────────────────────────────
  function validate(f: typeof form, isEditing: boolean): FormErrors {
    const errs: FormErrors = {};
    if (!f.fFirstName.trim()) errs.fFirstName = t("staff.dialog.validation.firstNameRequired");
    if (!f.fLastName.trim()) errs.fLastName = t("staff.dialog.validation.lastNameRequired");
    if (!isEditing) {
      if (!f.fUsername.trim()) {
        errs.fUsername = t("staff.dialog.validation.usernameRequired");
      } else if (f.fUsername.trim().length < 3) {
        errs.fUsername = t("staff.dialog.validation.usernameMinLength");
      } else if (!USERNAME_REGEX.test(f.fUsername.trim())) {
        errs.fUsername = t("staff.dialog.validation.usernameInvalid");
      }
      if (!f.fEmail.trim()) {
        errs.fEmail = t("staff.dialog.validation.emailRequired");
      } else if (!EMAIL_REGEX.test(f.fEmail.trim())) {
        errs.fEmail = t("staff.dialog.validation.emailInvalid");
      }
      if (!f.fPassword) {
        errs.fPassword = t("staff.dialog.validation.passwordRequired");
      } else if (f.fPassword.length < 6) {
        errs.fPassword = t("staff.dialog.validation.passwordMinLength");
      }
    }
    return errs;
  }

  const currentErrors = validate(form, !!editingStaff);
  const hasErrors = Object.keys(currentErrors).length > 0;

  function handleBlur(field: string) {
    setTouched(prev => new Set(prev).add(field));
  }

  function getError(field: keyof FormErrors): string | undefined {
    return touched.has(field) ? currentErrors[field] : undefined;
  }

  // ── Queries ──────────────────────────────────────────────────────────────

  const staffQuery = useAdminUsers({
    role: roleFilter !== "all" ? roleFilter : undefined,
    search: search || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();

  const users = staffQuery.data?.data ?? [];
  const pagination = staffQuery.data?.pagination;
  const totalCount = pagination?.total ?? 0;
  const totalPages = pagination?.totalPages ?? 1;
  const isLoading = staffQuery.isLoading;

  // Filter to only staff & admin roles client-side (API may return all if role param not supported for filtering)
  const staffUsers = useMemo(() =>
    users.filter(u => u.role === "STAFF" || u.role === "ADMIN"),
    [users]
  );

  // ── Handlers ──────────────────────────────────────────────────────────────

  function openAdd() {
    setEditingStaff(null);
    setForm(EMPTY_FORM);
    setTouched(new Set());
    setPermOpen(false);
    setDialogOpen(true);
  }

  function openEdit(s: User) {
    setEditingStaff(s);
    setForm({
      fFirstName: s.firstName ?? "",
      fLastName: s.lastName ?? "",
      fUsername: s.username ?? "",
      fEmail: s.email,
      fPassword: "",
      fRole: s.role as "ADMIN" | "STAFF",
      fIsActive: s.isActive,
    });
    setTouched(new Set());
    setPermOpen(false);
    setDialogOpen(true);
  }

  async function handleSave() {
    // Mark all fields as touched so errors show
    setTouched(new Set(["fFirstName", "fLastName", "fUsername", "fEmail", "fPassword"]));
    if (hasErrors) return;
    try {
      if (editingStaff) {
        await updateUser.mutateAsync({
          id: editingStaff.id,
          payload: {
            firstName: form.fFirstName,
            lastName: form.fLastName,
            role: form.fRole,
            isActive: form.fIsActive,
          },
        });
        toast.success(t("staff.toastUpdated"));
      } else {
        await createUser.mutateAsync({
          email: form.fEmail,
          username: form.fUsername,
          password: form.fPassword,
          firstName: form.fFirstName,
          lastName: form.fLastName,
          role: form.fRole,
        });
        const roleName = form.fRole === "ADMIN" ? t("staff.roleAdmin") : t("staff.roleStaff");
        toast.success(t("staff.toastCreated", { role: roleName }));
      }
      setDialogOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  async function handleDeactivate() {
    if (!deactivateTarget) return;
    try {
      await updateUser.mutateAsync({
        id: deactivateTarget.id,
        payload: { isActive: false },
      });
      toast.success(t("staff.toastDeactivated"));
      setDeactivateTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  async function handleReactivate(s: User) {
    try {
      await updateUser.mutateAsync({ id: s.id, payload: { isActive: true } });
      toast.success(t("staff.toastReactivated"));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  function setF<K extends keyof typeof EMPTY_FORM>(key: K, val: (typeof EMPTY_FORM)[K]) {
    setForm(prev => ({ ...prev, [key]: val }));
  }

  const saving = createUser.isPending || updateUser.isPending;

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold text-foreground">{t("staff.heading")}</h1>
          <Badge variant="secondary">{totalCount}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("staff.searchPlaceholder")}
              className="pl-8 w-52"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <Select value={roleFilter} onValueChange={v => { setRoleFilter(v as typeof roleFilter); setPage(1); }}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder={t("staff.allRoles")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("staff.allRoles")}</SelectItem>
              <SelectItem value="ADMIN">{t("staff.roleAdmin")}</SelectItem>
              <SelectItem value="STAFF">{t("staff.roleStaff")}</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={openAdd}
            className="bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90"
          >
            <Plus className="h-4 w-4" />
            {t("staff.addStaff")}
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="border rounded-lg bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("staff.colStaff")}</TableHead>
              <TableHead>{t("staff.colRole")}</TableHead>
              <TableHead>{t("staff.colUsername")}</TableHead>
              <TableHead>{t("staff.colJoinDate")}</TableHead>
              <TableHead>{t("staff.colStatus")}</TableHead>
              <TableHead className="text-right">{t("staff.colActions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-8 w-8 rounded-full" />
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-40" />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : staffUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                  {t("staff.empty")}
                </TableCell>
              </TableRow>
            ) : staffUsers.map(s => (
              <TableRow key={s.id}>
                {/* Avatar + name */}
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8 flex-shrink-0 ring-1 ring-[hsl(var(--brand)/0.35)] ring-offset-1 ring-offset-background">
                      <AvatarImage src={s.avatarUrl ?? undefined} alt={fullName(s)} />
                      <AvatarFallback className="text-xs font-semibold bg-[hsl(var(--brand)/0.15)] text-[hsl(var(--brand))]">
                        {initials(fullName(s))}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm leading-none">{fullName(s)}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{s.email}</p>
                    </div>
                  </div>
                </TableCell>

                {/* Role */}
                <TableCell>
                  {s.role === "ADMIN" ? (
                    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold
                      bg-[hsl(var(--brand)/0.15)] text-[hsl(var(--brand))] border border-[hsl(var(--brand)/0.3)]">
                      {t("staff.roleAdmin")}
                    </span>
                  ) : (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                      {t("staff.roleStaff")}
                    </Badge>
                  )}
                </TableCell>

                {/* Username */}
                <TableCell className="text-sm text-muted-foreground">
                  {s.username ?? "\u2014"}
                </TableCell>

                {/* Joined / created */}
                <TableCell className="text-sm text-muted-foreground">
                  {relativeTime(s.createdAt, t)}
                </TableCell>

                {/* Status */}
                <TableCell>
                  {s.isActive ? (
                    <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 border-0">
                      {t("staff.statusActive")}
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-muted-foreground">
                      {t("staff.statusInactive")}
                    </Badge>
                  )}
                </TableCell>

                {/* Actions */}
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEdit(s)}>
                        <Pencil className="h-4 w-4 mr-2" />
                        {t("staff.actionEdit")}
                      </DropdownMenuItem>
                      {s.isActive ? (
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => setDeactivateTarget(s)}
                        >
                          <UserX className="h-4 w-4 mr-2" />
                          {t("staff.actionDisable")}
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onClick={() => handleReactivate(s)}>
                          <UserCheck className="h-4 w-4 mr-2" />
                          {t("staff.actionReactivate")}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{t("staff.pagination", { start: (page - 1) * PAGE_SIZE + 1, end: Math.min(page * PAGE_SIZE, totalCount), total: totalCount })}</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-3">Trang {page} / {totalPages}</span>
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{editingStaff ? t("staff.dialog.editTitle") : t("staff.dialog.addTitle")}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* First Name */}
            <div className="space-y-1.5">
              <Label>{t("staff.dialog.firstNameLabel")} <span className="text-destructive">*</span></Label>
              <Input
                placeholder={t("staff.dialog.firstNamePlaceholder")}
                value={form.fFirstName}
                onChange={e => setF("fFirstName", e.target.value)}
                onBlur={() => handleBlur("fFirstName")}
                className={getError("fFirstName") ? "border-destructive" : ""}
              />
              {getError("fFirstName") && <p className="text-xs text-destructive">{getError("fFirstName")}</p>}
            </div>

            {/* Last Name */}
            <div className="space-y-1.5">
              <Label>{t("staff.dialog.lastNameLabel")} <span className="text-destructive">*</span></Label>
              <Input
                placeholder={t("staff.dialog.lastNamePlaceholder")}
                value={form.fLastName}
                onChange={e => setF("fLastName", e.target.value)}
                onBlur={() => handleBlur("fLastName")}
                className={getError("fLastName") ? "border-destructive" : ""}
              />
              {getError("fLastName") && <p className="text-xs text-destructive">{getError("fLastName")}</p>}
            </div>

            {/* Username (add only) */}
            {!editingStaff && (
              <div className="space-y-1.5">
                <Label>{t("staff.dialog.usernameLabel")} <span className="text-destructive">*</span></Label>
                <Input
                  placeholder={t("staff.dialog.usernamePlaceholder")}
                  value={form.fUsername}
                  onChange={e => setF("fUsername", e.target.value)}
                  onBlur={() => handleBlur("fUsername")}
                  className={getError("fUsername") ? "border-destructive" : ""}
                />
                {getError("fUsername") && <p className="text-xs text-destructive">{getError("fUsername")}</p>}
              </div>
            )}

            {/* Email */}
            <div className="space-y-1.5">
              <Label>{t("staff.dialog.emailLabel")} {!editingStaff && <span className="text-destructive">*</span>}</Label>
              <Input
                placeholder={t("staff.dialog.emailPlaceholder")}
                type="email"
                value={form.fEmail}
                onChange={e => setF("fEmail", e.target.value)}
                onBlur={() => handleBlur("fEmail")}
                disabled={!!editingStaff}
                className={getError("fEmail") ? "border-destructive" : ""}
              />
              {getError("fEmail") && <p className="text-xs text-destructive">{getError("fEmail")}</p>}
            </div>

            {/* Password (add only) */}
            {!editingStaff && (
              <div className="space-y-1.5">
                <Label>{t("staff.dialog.passwordLabel")} <span className="text-destructive">*</span></Label>
                <Input
                  type="password"
                  placeholder={t("staff.dialog.passwordPlaceholder")}
                  value={form.fPassword}
                  onChange={e => setF("fPassword", e.target.value)}
                  onBlur={() => handleBlur("fPassword")}
                  className={getError("fPassword") ? "border-destructive" : ""}
                />
                {getError("fPassword") && <p className="text-xs text-destructive">{getError("fPassword")}</p>}
                {form.fPassword && (
                  <div className="space-y-1">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map(lvl => (
                        <div
                          key={lvl}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            strength >= lvl ? STRENGTH_COLOR[strength] : "bg-muted"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">{STRENGTH_LABEL_KEYS[strength] ? t(`staff.${STRENGTH_LABEL_KEYS[strength]}`) : ""}</p>
                  </div>
                )}
              </div>
            )}

            {/* Role */}
            <div className="space-y-1.5">
              <Label>{t("staff.dialog.roleLabel")}</Label>
              <Select value={form.fRole} onValueChange={v => setF("fRole", v as "ADMIN" | "STAFF")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">{t("staff.roleAdmin")}</SelectItem>
                  <SelectItem value="STAFF">{t("staff.roleStaff")}</SelectItem>
                </SelectContent>
              </Select>

              {/* Permissions collapsible */}
              <Collapsible open={permOpen} onOpenChange={setPermOpen}>
                <CollapsibleTrigger asChild>
                  <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors mt-1">
                    {permOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    {t("staff.dialog.viewPermissions")}
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-2 rounded-md border bg-muted/40 p-3 text-xs space-y-2">
                    <div>
                      <p className="font-semibold text-foreground mb-1">{t("staff.dialog.adminPermsTitle")}</p>
                      <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                        <li>{t("staff.dialog.adminPerm1")}</li>
                        <li>{t("staff.dialog.adminPerm2")}</li>
                        <li>{t("staff.dialog.adminPerm3")}</li>
                        <li>{t("staff.dialog.adminPerm4")}</li>
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-foreground mb-1">{t("staff.dialog.staffPermsTitle")}</p>
                      <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                        <li>{t("staff.dialog.staffPerm1")}</li>
                        <li>{t("staff.dialog.staffPerm2")}</li>
                        <li>{t("staff.dialog.staffPerm3")}</li>
                        <li>{t("staff.dialog.staffPerm4")}</li>
                      </ul>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>

            {/* Status */}
            <div className="flex items-center justify-between rounded-md border px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">{t("staff.dialog.accountStatusLabel")}</p>
                <p className="text-xs text-muted-foreground">{t("staff.dialog.accountStatusHelp")}</p>
              </div>
              <Switch checked={form.fIsActive} onCheckedChange={v => setF("fIsActive", v)} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>{t("staff.dialog.cancel")}</Button>
            <Button
              disabled={saving || hasErrors}
              onClick={handleSave}
              className="bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("staff.dialog.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deactivate AlertDialog */}
      <AlertDialog open={!!deactivateTarget} onOpenChange={open => !open && setDeactivateTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("staff.disableDialogTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("staff.disableDialogDescPrefix")}{" "}
              <strong>{deactivateTarget ? fullName(deactivateTarget) : ""}</strong> {t("staff.disableDialogDescSuffix")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("staff.dialog.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivate}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {updateUser.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
              {t("staff.disableConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
