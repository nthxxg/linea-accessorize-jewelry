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

// ─── Types ────────────────────────────────────────────────────────────────────

interface StaffMember {
  id: string;
  fullName: string;
  email: string;
  role: "admin" | "staff";
  department?: string;
  isActive: boolean;
  lastActiveAt?: string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const now = new Date();
const daysAgo = (d: number) =>
  new Date(now.getTime() - d * 86_400_000).toISOString();
const hoursAgo = (h: number) =>
  new Date(now.getTime() - h * 3_600_000).toISOString();

const INITIAL_STAFF: StaffMember[] = [
  { id: "s1",  fullName: "Nguyễn Thị Lan",    email: "lan.nguyen@linea.vn",    role: "admin", department: "Management",        isActive: true,  lastActiveAt: hoursAgo(1)   },
  { id: "s2",  fullName: "Trần Văn Minh",      email: "minh.tran@linea.vn",     role: "admin", department: "Finance",           isActive: true,  lastActiveAt: hoursAgo(3)   },
  { id: "s3",  fullName: "Phạm Thị Hoa",       email: "hoa.pham@linea.vn",      role: "staff", department: "Sales",             isActive: true,  lastActiveAt: daysAgo(1)    },
  { id: "s4",  fullName: "Lê Quang Huy",       email: "huy.le@linea.vn",        role: "staff", department: "Warehouse",         isActive: true,  lastActiveAt: daysAgo(2)    },
  { id: "s5",  fullName: "Đỗ Thị Mai",         email: "mai.do@linea.vn",        role: "staff", department: "Customer Support",  isActive: true,  lastActiveAt: hoursAgo(5)   },
  { id: "s6",  fullName: "Vũ Hoàng Nam",       email: "nam.vu@linea.vn",        role: "staff", department: "Marketing",         isActive: true,  lastActiveAt: daysAgo(3)    },
  { id: "s7",  fullName: "Bùi Thị Thu",        email: "thu.bui@linea.vn",       role: "staff", department: "Sales",             isActive: false, lastActiveAt: daysAgo(14)   },
  { id: "s8",  fullName: "Hoàng Minh Tuấn",    email: "tuan.hoang@linea.vn",    role: "staff", department: "Warehouse",         isActive: true,  lastActiveAt: daysAgo(0)    },
  { id: "s9",  fullName: "Nguyễn Văn Đức",     email: "duc.nguyen@linea.vn",    role: "admin", department: "IT",                isActive: true,  lastActiveAt: hoursAgo(2)   },
  { id: "s10", fullName: "Trần Thị Bích",      email: "bich.tran@linea.vn",     role: "staff", department: "Customer Support",  isActive: false, lastActiveAt: daysAgo(30)   },
  { id: "s11", fullName: "Lê Thị Hương",       email: "huong.le@linea.vn",      role: "staff", department: "Marketing",         isActive: true,  lastActiveAt: daysAgo(5)    },
  { id: "s12", fullName: "Phạm Đình Khoa",     email: "khoa.pham@linea.vn",     role: "staff", department: "Warehouse",         isActive: true,  lastActiveAt: daysAgo(1)    },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function relativeTime(iso?: string): string {
  if (!iso) return "—";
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
  fName: "", fEmail: "", fPassword: "",
  fRole: "staff" as "admin" | "staff",
  fDepartment: "", fIsActive: true,
};

const PAGE_SIZE = 10;

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminStaff() {
  const [staff, setStaff]               = useState<StaffMember[]>(INITIAL_STAFF);
  const [search, setSearch]             = useState("");
  const [roleFilter, setRoleFilter]     = useState<"all" | "admin" | "staff">("all");
  const [page, setPage]                 = useState(1);
  const [dialogOpen, setDialogOpen]     = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<StaffMember | null>(null);
  const [saving, setSaving]             = useState(false);
  const [permOpen, setPermOpen]         = useState(false);
  const [form, setForm]                 = useState(EMPTY_FORM);

  const strength = computeStrength(form.fPassword);

  // ── Filtered / paged ──────────────────────────────────────────────────────

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return staff.filter(s => {
      const matchSearch = !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.department ?? "").toLowerCase().includes(q);
      const matchRole = roleFilter === "all" || s.role === roleFilter;
      return matchSearch && matchRole;
    });
  }, [staff, search, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ── Handlers ──────────────────────────────────────────────────────────────

  function openAdd() {
    setEditingStaff(null);
    setForm(EMPTY_FORM);
    setPermOpen(false);
    setDialogOpen(true);
  }

  function openEdit(s: StaffMember) {
    setEditingStaff(s);
    setForm({ fName: s.fullName, fEmail: s.email, fPassword: "", fRole: s.role, fDepartment: s.department ?? "", fIsActive: s.isActive });
    setPermOpen(false);
    setDialogOpen(true);
  }

  function handleSave() {
    setSaving(true);
    setTimeout(() => {
      if (editingStaff) {
        setStaff(prev => prev.map(s =>
          s.id === editingStaff.id
            ? { ...s, fullName: form.fName, role: form.fRole, department: form.fDepartment || undefined, isActive: form.fIsActive }
            : s
        ));
      } else {
        const newMember: StaffMember = {
          id: `s${Date.now()}`,
          fullName: form.fName,
          email: form.fEmail,
          role: form.fRole,
          department: form.fDepartment || undefined,
          isActive: form.fIsActive,
          lastActiveAt: undefined,
        };
        setStaff(prev => [newMember, ...prev]);
      }
      setSaving(false);
      setDialogOpen(false);
    }, 600);
  }

  function handleDeactivate() {
    if (!deactivateTarget) return;
    setStaff(prev => prev.map(s => s.id === deactivateTarget.id ? { ...s, isActive: false } : s));
    setDeactivateTarget(null);
  }

  function handleReactivate(s: StaffMember) {
    setStaff(prev => prev.map(m => m.id === s.id ? { ...m, isActive: true } : m));
  }

  function setF<K extends keyof typeof EMPTY_FORM>(key: K, val: (typeof EMPTY_FORM)[K]) {
    setForm(prev => ({ ...prev, [key]: val }));
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold text-foreground">Staff Management</h1>
          <Badge variant="secondary">{staff.length}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search staff…"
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
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="staff">Staff</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={openAdd}
            className="bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))] hover:bg-[hsl(var(--gold))]/90"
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
              <TableHead>Department</TableHead>
              <TableHead>Last Active</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paged.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                  No staff members found.
                </TableCell>
              </TableRow>
            ) : paged.map(s => (
              <TableRow key={s.id}>
                {/* Avatar + name */}
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0
                      bg-[hsl(var(--gold)/0.15)] text-[hsl(var(--gold))]">
                      {initials(s.fullName)}
                    </div>
                    <div>
                      <p className="font-medium text-sm leading-none">{s.fullName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{s.email}</p>
                    </div>
                  </div>
                </TableCell>

                {/* Role */}
                <TableCell>
                  {s.role === "admin" ? (
                    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold
                      bg-[hsl(var(--gold)/0.15)] text-[hsl(var(--gold))] border border-[hsl(var(--gold)/0.3)]">
                      Admin
                    </span>
                  ) : (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                      Staff
                    </Badge>
                  )}
                </TableCell>

                {/* Department */}
                <TableCell className="text-sm text-muted-foreground">
                  {s.department ?? "—"}
                </TableCell>

                {/* Last active */}
                <TableCell className="text-sm text-muted-foreground">
                  {relativeTime(s.lastActiveAt)}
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
          <span>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}</span>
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
            {/* Full Name */}
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input
                placeholder="Nguyễn Thị Lan"
                value={form.fName}
                onChange={e => setF("fName", e.target.value)}
              />
            </div>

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
              <Select value={form.fRole} onValueChange={v => setF("fRole", v as "admin" | "staff")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="staff">Staff</SelectItem>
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

            {/* Department */}
            <div className="space-y-1.5">
              <Label>Department <span className="text-muted-foreground">(optional)</span></Label>
              <Input
                placeholder="e.g. Warehouse, Sales, Marketing"
                value={form.fDepartment}
                onChange={e => setF("fDepartment", e.target.value)}
              />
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
              disabled={saving || !form.fName || !form.fEmail}
              onClick={handleSave}
              className="bg-[hsl(var(--gold))] text-[hsl(var(--gold-foreground))] hover:bg-[hsl(var(--gold))]/90"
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
              <strong>{deactivateTarget?.fullName}</strong> from logging in. Continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivate}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
