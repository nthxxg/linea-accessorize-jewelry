import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { usePermission } from "@/hooks/usePermission";
import { getErrorMessage } from "@/services/apiClient";
import Plus from "lucide-react/dist/esm/icons/plus";
import Search from "lucide-react/dist/esm/icons/search";
import MoreHorizontal from "lucide-react/dist/esm/icons/more-horizontal";
import ChevronUp from "lucide-react/dist/esm/icons/chevron-up";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down";
import ChevronsUpDown from "lucide-react/dist/esm/icons/chevrons-up-down";
import Trash2 from "lucide-react/dist/esm/icons/trash-2";
import EditIcon from "lucide-react/dist/esm/icons/edit";
import Copy from "lucide-react/dist/esm/icons/copy";
import X from "lucide-react/dist/esm/icons/x";
import ExternalLink from "lucide-react/dist/esm/icons/external-link";
import ProductApprovalWorkflow from "@/components/admin/ProductApprovalWorkflow";
import { cn, formatVND } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useAdminProducts,
  useDeleteProduct,
  useBulkUpdateStatus,
} from "@/hooks/useAdminQueries";
import { useCategories } from "@/hooks/useProductQueries";
import type { ProductListItem } from "@/types/api.types";
import type { AdminProductParams } from "@/services/adminService";

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_OPTIONS = ["All", "Active", "Inactive", "Draft", "Pending", "Out of Stock"];

const STATUS_MAP: Record<string, string> = {
  Active: "ACTIVE",
  Inactive: "INACTIVE",
  Draft: "DRAFT",
  Pending: "PENDING_APPROVAL",
  "Out of Stock": "ACTIVE",
};

const STATUS_CLASS: Record<string, string> = {
  ACTIVE:           "bg-green-100 text-green-700 border-green-200",
  INACTIVE:         "bg-gray-100 text-gray-500 border-gray-200",
  DRAFT:            "bg-yellow-100 text-yellow-700 border-yellow-200",
  PENDING_APPROVAL: "bg-blue-100 text-blue-600 border-blue-200",
  DELETED:          "bg-red-100 text-red-600 border-red-200",
};

// ─── Sort icon helper ─────────────────────────────────────────────────────────

type SortField = "name" | "category" | "price" | "stockQuantity" | "status";

const SORT_FIELD_API: Record<SortField, string> = {
  name: "name",
  category: "category",
  price: "price",
  stockQuantity: "stockQuantity",
  status: "status",
};

function SortIcon({ col, sortCol, sortDir }: { col: string; sortCol: string; sortDir: "asc" | "desc" }) {
  if (sortCol !== col) return <ChevronsUpDown size={13} className="text-muted-foreground/50 ml-1" />;
  return sortDir === "asc"
    ? <ChevronUp size={13} className="ml-1" style={{ color: "hsl(var(--brand))" }} />
    : <ChevronDown size={13} className="ml-1" style={{ color: "hsl(var(--brand))" }} />;
}

// ─── Table Loading Skeleton ──────────────────────────────────────────────────

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-b border-border">
          <td className="py-3 pl-5"><Skeleton className="h-4 w-4" /></td>
          <td className="py-3 pr-3"><Skeleton className="h-10 w-10 rounded-md" /></td>
          <td className="py-3 pr-4">
            <Skeleton className="h-4 w-32 mb-1" />
            <Skeleton className="h-3 w-20" />
          </td>
          <td className="py-3 pr-4 hidden sm:table-cell"><Skeleton className="h-5 w-16" /></td>
          <td className="py-3 text-right"><Skeleton className="h-4 w-24 ml-auto" /></td>
          <td className="py-3 text-center"><Skeleton className="h-4 w-8 mx-auto" /></td>
          <td className="py-3"><Skeleton className="h-5 w-16" /></td>
          <td className="py-3 pr-5 text-right"><Skeleton className="h-6 w-6 ml-auto" /></td>
        </tr>
      ))}
    </>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminProducts() {
  const { t } = useTranslation("admin");
  const navigate = useNavigate();
  const { can } = usePermission();
  const canDelete = can("product:delete");
  const [search, setSearch] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sortCol, setSortCol] = useState<SortField>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const params: AdminProductParams = {
    page,
    limit: PER_PAGE,
    search: search.trim() || undefined,
    categoryId: filterCategoryId !== "All" ? filterCategoryId : undefined,
    status: filterStatus !== "All" ? STATUS_MAP[filterStatus] : undefined,
    sort: SORT_FIELD_API[sortCol],
    order: sortDir,
  };

  const { data: productsData, isLoading } = useAdminProducts(params);
  const { data: categoriesData } = useCategories();
  const { data: pendingData } = useAdminProducts({ status: 'PENDING_APPROVAL', limit: 1 });
  const deleteProduct = useDeleteProduct();
  const bulkUpdateStatus = useBulkUpdateStatus();

  const products = productsData?.data ?? [];
  const pagination = productsData?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const totalCount = pagination?.total ?? 0;

  const categories = categoriesData ?? [];
  const pendingCount = pendingData?.pagination?.total ?? 0;

  const toggleSort = (col: SortField) => {
    if (sortCol === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortCol(col); setSortDir("asc"); }
    setPage(1);
  };

  const toggleRow = (id: string) =>
    setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const toggleAll = () =>
    setSelected(selected.size === products.length ? new Set() : new Set(products.map((p) => p.id)));

  const STATUS_OPTION_LABELS: Record<string, string> = {
    All: t("products.statusAll"),
    Active: t("products.statusActive"),
    Inactive: t("products.statusInactive"),
    Draft: t("products.statusDraft"),
    Pending: t("products.statusPendingApproval"),
    "Out of Stock": t("products.statusOutOfStock"),
  };

  const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
    ACTIVE:           { label: t("products.statusActive"),          className: STATUS_CLASS.ACTIVE },
    INACTIVE:         { label: t("products.statusInactive"),        className: STATUS_CLASS.INACTIVE },
    DRAFT:            { label: t("products.statusDraft"),           className: STATUS_CLASS.DRAFT },
    PENDING_APPROVAL: { label: t("products.statusPendingApproval"), className: STATUS_CLASS.PENDING_APPROVAL },
    DELETED:          { label: t("products.statusDeleted"),         className: STATUS_CLASS.DELETED },
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProduct.mutateAsync(id);
      setSelected((s) => { const n = new Set(s); n.delete(id); return n; });
      setDeleteId(null);
      toast.success(t("products.toast.deleted"));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleBulkDelete = async () => {
    try {
      const ids = Array.from(selected);
      await Promise.all(ids.map((id) => deleteProduct.mutateAsync(id)));
      setSelected(new Set());
      setBulkDeleteOpen(false);
      toast.success(t('products.toast.bulkDeleted', { count: ids.length }));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const SortTh = ({ col, label, className }: { col: SortField; label: string; className?: string }) => (
    <th
      className={cn("pb-3 text-xs font-medium text-muted-foreground cursor-pointer select-none", className)}
      onClick={() => toggleSort(col)}
    >
      <span className="flex items-center gap-0.5">
        {label}<SortIcon col={col} sortCol={sortCol} sortDir={sortDir} />
      </span>
    </th>
  );

  return (
    <div className="space-y-4">
      {/* ── Page Tabs ── */}
      <Tabs defaultValue="all" className="space-y-4">
        <div className="flex items-center gap-3">
          <TabsList className="rounded-none h-9 bg-transparent border-b border-border w-full justify-start gap-0 p-0">
            <TabsTrigger
              value="all"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[hsl(var(--brand))] data-[state=active]:bg-transparent px-4 h-9 text-sm"
            >
              {t("products.tabAll")}
            </TabsTrigger>
            <TabsTrigger
              value="pending"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[hsl(var(--brand))] data-[state=active]:bg-transparent px-4 h-9 text-sm gap-2"
            >
              {t("products.tabPending")}
              {pendingCount > 0 && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white"
                  style={{ background: "hsl(var(--brand))" }}
                >
                  {pendingCount}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="all" className="mt-0">
          {/* ── Toolbar ── */}
          <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <h2 className="font-semibold text-foreground text-base whitespace-nowrap">{t("products.heading")}</h2>
          <Badge variant="secondary" className="text-xs font-normal">{totalCount}</Badge>
        </div>

        <div className="relative w-56">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={t("products.searchPlaceholder")}
            className="pl-8 h-9 rounded-none text-sm"
          />
        </div>

        <Select value={filterCategoryId} onValueChange={(v) => { setFilterCategoryId(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-36 rounded-none text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">{t("products.allCategories")}</SelectItem>
            {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-36 rounded-none text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s === "All" ? t("products.allStatuses") : STATUS_OPTION_LABELS[s] ?? s}</SelectItem>)}
          </SelectContent>
        </Select>

        <Button
          onClick={() => navigate("/quan-tri/san-pham/them-moi")}
          className="h-9 rounded-none gap-1.5 font-light"
          style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
        >
          <Plus size={15} /> {t("products.addProduct")}
        </Button>
      </div>

      {/* ── Bulk action bar ── */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 px-4 py-2.5 bg-[hsl(var(--brand)/0.08)] border border-[hsl(var(--brand)/0.3)] rounded-none">
          <span className="text-sm font-medium">{t("products.bulkSelected", { count: selected.size })}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-7 text-xs rounded-none gap-1.5">
                {t("products.bulkChangeStatus")}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-40">
              {(["ACTIVE", "INACTIVE", "DRAFT"] as const).map((s) => (
                <DropdownMenuItem
                  key={s}
                  className="text-sm cursor-pointer"
                  onClick={async () => {
                    try {
                      const ids = Array.from(selected);
                      await bulkUpdateStatus.mutateAsync({ productIds: ids, status: s });
                      setSelected(new Set());
                      toast.success(t('products.toast.bulkUpdated', { count: ids.length }));
                    } catch (error) {
                      toast.error(getErrorMessage(error));
                    }
                  }}
                >
                  <span className={cn("inline-block w-2 h-2 rounded-full mr-2", STATUS_CONFIG[s]?.className?.split(' ')[0])} />
                  {STATUS_CONFIG[s]?.label ?? s}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {canDelete && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setBulkDeleteOpen(true)}
              className="h-7 text-xs rounded-none gap-1.5"
            >
              <Trash2 size={13} /> {t("products.bulkDelete")}
            </Button>
          )}
          <button onClick={() => setSelected(new Set())} className="ml-auto text-muted-foreground hover:text-foreground">
            <X size={16} />
          </button>
        </div>
      )}

      {/* ── Table ── */}
      <div className="bg-background rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border">
              <tr className="text-left">
                <th className="pb-3 pl-5 pt-4 w-10">
                  <Checkbox
                    checked={products.length > 0 && selected.size === products.length}
                    onCheckedChange={toggleAll}
                    aria-label="Chọn tất cả"
                  />
                </th>
                <th className="pb-3 pt-4 pr-3 w-14 text-xs font-medium text-muted-foreground">{t("products.colImage")}</th>
                <SortTh col="name"          label={t("products.colName")} className="pt-4" />
                <SortTh col="category"      label={t("products.colCategory")} className="pt-4 hidden sm:table-cell" />
                <SortTh col="price"         label={t("products.colPrice")}    className="pt-4 text-right" />
                <SortTh col="stockQuantity" label={t("products.colStock")}    className="pt-4 text-center" />
                <SortTh col="status"        label={t("products.colStatus")}   className="pt-4" />
                <th className="pb-3 pt-4 pr-5 text-xs font-medium text-muted-foreground text-right">{t("products.colActions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <TableSkeleton />
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-muted-foreground text-sm">
                    {t("products.empty")}
                  </td>
                </tr>
              ) : products.map((product) => {
                const s = STATUS_CONFIG[product.status] ?? STATUS_CONFIG.ACTIVE;
                const primaryImg = product.images?.find((img: { isPrimary?: boolean }) => img.isPrimary);
                const imgUrl = primaryImg?.url ?? product.images?.[0]?.url ?? "/placeholder.svg";
                return (
                  <tr key={product.id} className={cn("hover:bg-muted/20 transition-colors", selected.has(product.id) && "bg-[hsl(var(--brand)/0.05)]")}>
                    <td className="py-3 pl-5">
                      <Checkbox checked={selected.has(product.id)} onCheckedChange={() => toggleRow(product.id)} />
                    </td>
                    <td className="py-3 pr-3">
                      <img src={imgUrl} alt={product.name} className="w-10 h-10 rounded-md object-cover bg-muted" />
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-foreground text-sm">{product.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{product.slug}</p>
                    </td>
                    <td className="py-3 pr-4 hidden sm:table-cell">
                      <Badge variant="outline" className="text-xs font-normal">{product.category?.name}</Badge>
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <span className="text-sm font-medium text-foreground">{formatVND(product.price)}</span>
                      {product.discountPrice != null && (
                        <p className="text-xs text-muted-foreground line-through">{formatVND(product.discountPrice)}</p>
                      )}
                    </td>
                    <td className="py-3 text-center">
                      <span className={cn("text-sm font-medium", product.stockQuantity < 5 && product.stockQuantity > 0 ? "text-destructive" : "text-foreground")}>
                        {product.stockQuantity}
                      </span>
                    </td>
                    <td className="py-3">
                      <span className={cn("inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border", s.className)}>
                        {s.label}
                      </span>
                    </td>
                    <td className="py-3 pr-5 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="p-1.5 text-muted-foreground hover:text-foreground transition-colors rounded hover:bg-muted">
                            <MoreHorizontal size={16} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36">
                          <DropdownMenuItem onClick={() => navigate(`/quan-tri/san-pham/${product.id}/chinh-sua`)} className="gap-2 text-sm cursor-pointer">
                            <EditIcon size={13} /> {t("products.actionEdit")}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate(`/quan-tri/san-pham/them-moi?duplicate=${product.id}`)} className="gap-2 text-sm cursor-pointer">
                            <Copy size={13} /> {t("products.actionDuplicate")}
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild className="gap-2 text-sm cursor-pointer">
                            <a href={`/san-pham/${product.slug}`} target="_blank" rel="noopener noreferrer">
                              <ExternalLink size={13} /> {t("products.actionView")}
                            </a>
                          </DropdownMenuItem>
                          {canDelete && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeleteId(product.id)}
                                className="gap-2 text-sm cursor-pointer text-destructive focus:text-destructive"
                              >
                                <Trash2 size={13} /> {t("products.actionDelete")}
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-border">
            <p className="text-xs text-muted-foreground">
              {t("products.paginationShowing")} {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, totalCount)} {t("products.paginationOf")} {totalCount}
            </p>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="h-7 px-2 rounded-none text-xs">{t("products.paginationPrev")}</Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Button
                  key={p}
                  variant={p === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPage(p)}
                  className={cn("h-7 w-7 p-0 rounded-none text-xs", p === page && "bg-foreground text-background")}
                >
                  {p}
                </Button>
              ))}
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="h-7 px-2 rounded-none text-xs">{t("products.paginationNext")}</Button>
            </div>
          </div>
        )}
      </div>

      {/* ── Single Delete AlertDialog ── */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">{t("products.deleteDialog.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("products.deleteDialog.description")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light">{t("products.dialog.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && handleDelete(deleteId)}
              className="rounded-none font-light bg-destructive hover:bg-destructive/90"
            >
              {t("products.deleteDialog.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Bulk Delete AlertDialog ── */}
      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif font-light">{t("products.deleteDialog.bulkTitle", { count: selected.size })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("products.deleteDialog.bulkDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light">{t("products.dialog.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkDelete} className="rounded-none font-light bg-destructive hover:bg-destructive/90">
              {t("products.deleteDialog.bulkConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
          </div>{/* close space-y-4 inner content */}
        </TabsContent>

        {/* ── Pending Approval Tab ── */}
        <TabsContent value="pending" className="mt-0">
          <ProductApprovalWorkflow />
        </TabsContent>
      </Tabs>
    </div>
  );
}
