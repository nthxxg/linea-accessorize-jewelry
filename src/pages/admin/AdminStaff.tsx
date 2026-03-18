import { useState, useMemo } from "react";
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
import type { User } from "@/types/api.types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function relativeTime(iso?: string): string {
  if (!iso) return "\u2014";
  const diff = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins < 2)   return "Just now";
  if (mins < 60)  return `${mins} minutes ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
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

const STRENGTH_LABEL = ["", "Weak", "Fair", "Good", "Strong"];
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

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminStaff() {
  const [search, setSearch]             = useState("");
  const [roleFilter, setRoleFilter]     = useState<"all" | "ADMIN" | "STAFF">("all");
  const [page, setPage]                 = useState(1);
  const [dialogOpen, setDialogOpen]     = useState(false);
  const [editingStaff, setEditingStaff] = useState<User | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null);
  const [permOpen, setPermOpen]         = useState(false);
  const [form, setForm]                 = useState(EMPTY_FORM);

  const strength = computeStrength(form.fPassword);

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
    setPermOpen(false);
    setDialogOpen(true);
  }

  function handleSave() {
    if (editingStaff) {
      updateUser.mutate(
        {
          id: editingStaff.id,
          payload: {
            firstName: form.fFirstName,
            lastName: form.fLastName,
            role: form.fRole,
            isActive: form.fIsActive,
          },
        },
        { onSuccess: () => setDialogOpen(false) }
      );
    } else {
      createUser.mutate(
        {
          email: form.fEmail,
          username: form.fUsername,
          password: form.fPassword,
          firstName: form.fFirstName,
          lastName: form.fLastName,
          role: form.fRole,
        },
        { onSuccess: () => setDialogOpen(false) }
      );
    }
  }

  function handleDeactivate() {
    if (!deactivateTarget) return;
    updateUser.mutate(
      { id: deactivateTarget.id, payload: { isActive: false } },
      { onSuccess: () => setDeactivateTarget(null) }
    );
  }

  function handleReactivate(s: User) {
    updateUser.mutate({ id: s.id, payload: { isActive: true } });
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
          <h1 className="text-xl font-semibold text-foreground">Staff Management</h1>
          <Badge variant="secondary">{totalCount}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search staff\u2026"
              className="pl-8 w-52"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <Select value={roleFilter} onValueChange={v => { setRoleFilter(v as typeof roleFilter); setPage(1); }}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="All roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="ADMIN">Admin</SelectItem>
              <SelectItem value="STAFF">Staff</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={openAdd}
            className="bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90"
          >
            <Plus className="h-4 w-4" />
            Add Staff
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="border rounded-lg bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Staff Member</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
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
                  No staff members found.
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
                      Admin
                    </span>
                  ) : (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                      Staff
                    </Badge>
                  )}
                </TableCell>

                {/* Username */}
                <TableCell className="text-sm text-muted-foreground">
                  {s.username ?? "\u2014"}
                </TableCell>

                {/* Joined / created */}
                <TableCell className="text-sm text-muted-foreground">
                  {relativeTime(s.createdAt)}
                </TableCell>

                {/* Status */}
                <TableCell>
                  {s.isActive ? (
                    <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 border-0">
                      Active
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-muted-foreground">
                      Inactive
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
                        Edit
                      </DropdownMenuItem>
                      {s.isActive ? (
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => setDeactivateTarget(s)}
                        >
                          <UserX className="h-4 w-4 mr-2" />
                          Deactivate
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onClick={() => handleReactivate(s)}>
                          <UserCheck className="h-4 w-4 mr-2" />
                          Reactivate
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
          <span>Showing {(page - 1) * PAGE_SIZE + 1}\u2013{Math.min(page * PAGE_SIZE, totalCount)} of {totalCount}</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-3">Page {page} / {totalPages}</span>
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
            <DialogTitle>{editingStaff ? "Edit Staff Member" : "Add Staff Member"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* First Name */}
            <div className="space-y-1.5">
              <Label>First Name</Label>
              <Input
                placeholder="Th\u1ECB Lan"
                value={form.fFirstName}
                onChange={e => setF("fFirstName", e.target.value)}
              />
            </div>

            {/* Last Name */}
            <div className="space-y-1.5">
              <Label>Last Name</Label>
              <Input
                placeholder="Nguy\u1EC5n"
                value={form.fLastName}
                onChange={e => setF("fLastName", e.target.value)}
              />
            </div>

            {/* Username (add only) */}
            {!editingStaff && (
              <div className="space-y-1.5">
                <Label>Username</Label>
                <Input
                  placeholder="lan.nguyen"
                  value={form.fUsername}
                  onChange={e => setF("fUsername", e.target.value)}
                />
              </div>
            )}

            {/* Email */}
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                placeholder="staff@linea.vn"
                type="email"
                value={form.fEmail}
                onChange={e => setF("fEmail", e.target.value)}
                disabled={!!editingStaff}
              />
            </div>

            {/* Password (add only) */}
            {!editingStaff && (
              <div className="space-y-1.5">
                <Label>Password</Label>
                <Input
                  type="password"
                  placeholder="At least 8 characters"
                  value={form.fPassword}
                  onChange={e => setF("fPassword", e.target.value)}
                />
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
                    <p className="text-xs text-muted-foreground">{STRENGTH_LABEL[strength]}</p>
                  </div>
                )}
              </div>
            )}

            {/* Role */}
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={form.fRole} onValueChange={v => setF("fRole", v as "ADMIN" | "STAFF")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                  <SelectItem value="STAFF">Staff</SelectItem>
                </SelectContent>
              </Select>

              {/* Permissions collapsible */}
              <Collapsible open={permOpen} onOpenChange={setPermOpen}>
                <CollapsibleTrigger asChild>
                  <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors mt-1">
                    {permOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    View role permissions
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-2 rounded-md border bg-muted/40 p-3 text-xs space-y-2">
                    <div>
                      <p className="font-semibold text-foreground mb-1">Admin</p>
                      <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                        <li>Full access to all modules</li>
                        <li>Manage staff & system settings</li>
                        <li>View financial reports</li>
                        <li>Manage products, orders, customers</li>
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-foreground mb-1">Staff</p>
                      <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                        <li>View and process orders</li>
                        <li>Manage inventory levels</li>
                        <li>View customer info (read-only)</li>
                        <li>No access to reports or settings</li>
                      </ul>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>

            {/* Status */}
            <div className="flex items-center justify-between rounded-md border px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">Account Status</p>
                <p className="text-xs text-muted-foreground">Allow this staff member to log in</p>
              </div>
              <Switch checked={form.fIsActive} onCheckedChange={v => setF("fIsActive", v)} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              disabled={saving || !form.fFirstName || !form.fEmail || (!editingStaff && !form.fPassword)}
              onClick={handleSave}
              className="bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] hover:bg-[hsl(var(--brand))]/90"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deactivate AlertDialog */}
      <AlertDialog open={!!deactivateTarget} onOpenChange={open => !open && setDeactivateTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate Staff Account</AlertDialogTitle>
            <AlertDialogDescription>
              Deactivating this account will prevent{" "}
              <strong>{deactivateTarget ? fullName(deactivateTarget) : ""}</strong> from logging in. Continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivate}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {updateUser.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
