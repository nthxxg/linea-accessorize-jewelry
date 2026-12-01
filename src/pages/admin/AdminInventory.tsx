import { useState } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { getErrorMessage } from "@/services/apiClient";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { format } from "date-fns";
import {
  Search, Plus, Minus, Check, X, Loader2, Eye, Package,
  AlertTriangle, TrendingDown, DollarSign,
  CalendarIcon, Trash2, List,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from "@/components/ui/table";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn, formatVND } from "@/lib/utils";
import {
  useInventory,
  useInventoryStats,
  useCreateInventoryTransaction,
  useAdminSuppliers,
  useGrns,
  useCreateGrn,
  useConfirmGrn,
  useRejectGrn,
  useGrnDetail,
  useAdminVariants,
  useDeleteGrn,
  useGrnProductPicker,
} from "@/hooks/useAdminQueries";
import { useCategories } from "@/hooks/useProductQueries";
import { usePermission } from "@/hooks/usePermission";
import type { InventoryItem, GrnListItem, ConfirmGrnReceivedItem } from "@/services/adminService";
import { ProductPickerCombobox } from "@/components/admin/ProductPickerCombobox";
import { GrnProductBrowserDialog } from "@/components/admin/GrnProductBrowserDialog";
import { QuickAddProductDialog } from "@/components/admin/QuickAddProductDialog";
import { ConfirmGrnDialog } from "@/components/admin/ConfirmGrnDialog";

// ─── Types ────────────────────────────────────────────────────────────────────

interface GRNItem {
  id: string; productId: string; variantId: string;
  qty: number; unitCost: number;
}

// ─── Sub-component: variant cell (must be component because uses hook) ──────

function GrnVariantCell({
  row, allProducts, onUpdate,
}: {
  row: GRNItem;
  allProducts: InventoryItem[];
  onUpdate: (id: string, field: keyof GRNItem, value: string | number) => void;
}) {
  const product = allProducts.find(p => p.productId === row.productId);
  const { data: variants, isLoading } = useAdminVariants(
    product?.hasVariants ? row.productId : undefined,
  );

  if (!row.productId) return <span className="text-muted-foreground text-sm">—</span>;
  if (!product?.hasVariants) return <span className="text-muted-foreground text-sm">Không có biến thể</span>;
  if (isLoading) return <Skeleton className="h-8 w-32" />;

  const handleVariantChange = (v: string) => {
    onUpdate(row.id, "variantId", v);
    const picked = variants?.find(x => x.id === v);
    if (picked?.costPrice != null) {
      onUpdate(row.id, "unitCost", picked.costPrice);
    }
  };

  return (
    <Select value={row.variantId} onValueChange={handleVariantChange}>
      <SelectTrigger className="h-8 text-sm">
        <SelectValue placeholder="Chọn biến thể..." />
      </SelectTrigger>
      <SelectContent>
        {variants?.map(v => (
          <SelectItem key={v.id} value={v.id}>
            {v.attributes.map(a => a.value).join(' / ') || v.sku} — Tồn: {v.stockQuantity}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const stockStatus = (item: InventoryItem) => {
  if (item.stockQuantity === 0) return "out";
  if (item.stockQuantity <= item.minStockLevel) return "low";
  return "in";
};

const StatusBadge = ({ item }: { item: InventoryItem }) => {
  const { t } = useTranslation("admin");
  const s = stockStatus(item);
  if (s === "out") return <Badge className="bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/10">{t("inventory.statusOutOfStock")}</Badge>;
  if (s === "low") return <Badge className="bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-50">{t("inventory.statusLowStock")}</Badge>;
  return <Badge className="bg-green-50 text-green-700 border-green-200 hover:bg-green-50">{t("inventory.statusInStock")}</Badge>;
};

const GrnStatusBadge = ({ status }: { status: string }) => {
  const { t } = useTranslation("admin");
  if (status === "CONFIRMED")
    return <Badge className="bg-green-50 text-green-700 border-green-200 hover:bg-green-50">{t("inventory.grn.statusConfirmed")}</Badge>;
  if (status === "REJECTED")
    return <Badge className="bg-red-50 text-red-700 border-red-200 hover:bg-red-50">{t("inventory.grn.statusRejected")}</Badge>;
  return <Badge variant="secondary">{t("inventory.grn.statusDraft")}</Badge>;
};

const PAGE_SIZE = 10;

// ─── Skeleton Rows ───────────────────────────────────────────────────────────

const StockTableSkeleton = () => (
  <>
    {Array.from({ length: 5 }).map((_, i) => (
      <TableRow key={i}>
        <TableCell><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-20 mt-1" /></TableCell>
        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
        <TableCell className="text-right"><Skeleton className="h-4 w-8 ml-auto" /></TableCell>
        <TableCell className="text-right"><Skeleton className="h-4 w-8 ml-auto" /></TableCell>
        <TableCell><Skeleton className="h-5 w-16" /></TableCell>
        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
        <TableCell className="text-right"><Skeleton className="h-7 w-14 ml-auto" /></TableCell>
      </TableRow>
    ))}
  </>
);

const KpiSkeleton = () => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
    {Array.from({ length: 4 }).map((_, i) => (
      <div key={i} className="rounded-lg border border-border bg-card p-4 space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-16" />
      </div>
    ))}
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminInventory() {
  const { t } = useTranslation("admin");
  const { can } = usePermission();
  // ── Stock tab state ──────────────────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [filterCategoryId, setFilterCategoryId] = useState("All");
  const [stockPage, setStockPage] = useState(1);
  const [adjustingId, setAdjustingId] = useState<string | null>(null);
  const [deleteGrnId, setDeleteGrnId] = useState<string | null>(null);
  const [adjustQty, setAdjustQty] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");

  // ── API hooks ──────────────────────────────────────────────────────────
  const stockLevelFilter: 'low' | 'out' | 'in' | undefined =
    statusFilter === "Low Stock" ? 'low' :
    statusFilter === "Out of Stock" ? 'out' :
    statusFilter === "In Stock" ? 'in' :
    undefined;

  const { data: categoriesData } = useCategories();

  // Derive effective category — auto-resets to "All" if the selected category
  // was deactivated or deleted while the filter was active (avoids a ghost-ID query).
  const effectiveCategoryId =
    filterCategoryId === "All" ||
    categoriesData?.some(c => c.id === filterCategoryId && c.isActive)
      ? filterCategoryId
      : "All";

  const { data: inventoryData, isLoading: inventoryLoading } = useInventory({
    page: stockPage,
    limit: PAGE_SIZE,
    search: search || undefined,
    stockLevel: stockLevelFilter,
    categoryId: effectiveCategoryId !== "All" ? effectiveCategoryId : undefined,
  });
  const { data: inventoryStats, isLoading: statsLoading } = useInventoryStats();
  const { data: suppliersData, isLoading: suppliersLoading } = useAdminSuppliers({ limit: 100 });
  const adjustMutation = useCreateInventoryTransaction();

  const stockItems = inventoryData?.data ?? [];
  const totalSKUs = inventoryData?.pagination?.total ?? 0;
  const stockPages = inventoryData?.pagination?.totalPages ?? 1;

  // Current item being adjusted (for variant selector)
  const adjustingItem = stockItems.find(i => i.id === adjustingId) ?? null;
  const { data: variantsForAdjust } = useAdminVariants(
    adjustingItem?.hasVariants ? adjustingItem.productId : undefined,
  );

  const lowStockCount = inventoryStats?.lowStock ?? 0;
  const outOfStockCount = inventoryStats?.outOfStock ?? 0;
  const totalValue = inventoryStats?.totalValue ?? 0;

  const suppliers = suppliersData?.data ?? [];


  // ── GRN form state ───────────────────────────────────────────────────────
  const [grnSupplier, setGrnSupplier] = useState("");
  const [grnDate, setGrnDate] = useState<Date | undefined>(new Date());
  const [grnDateOpen, setGrnDateOpen] = useState(false);
  const [grnReference, setGrnReference] = useState("");
  const [grnNotes, setGrnNotes] = useState("");
  const [grnItems, setGrnItems] = useState<GRNItem[]>([]);

  // GRN product picker state
  const [includeDraft, setIncludeDraft] = useState(false);
  const [bulkPickerOpen, setBulkPickerOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  // ── History status filter ────────────────────────────────────────────────
  // Radix Select forbids SelectItem value="". Use "all" as the non-empty sentinel.
  const [historyStatusFilter, setHistoryStatusFilter] = useState("all");

  // ── Reject GRN state ─────────────────────────────────────────────────────
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  // ── Confirm GRN state ────────────────────────────────────────────────────
  const [confirmingGrnId, setConfirmingGrnId] = useState<string | null>(null);

  // Load all non-deleted products to lookup name/sku/hasVariants for GrnVariantCell and validation
  const { data: allProductsData } = useGrnProductPicker({ includeDraft: true, includeInactive: true });
  const allProducts = allProductsData?.data ?? [];

  // ── History tab state (API-backed) ─────────────────────────────────────
  const [historySearch, setHistorySearch] = useState("");
  const [historyPage, setHistoryPage] = useState(1);
  const [viewingGrnId, setViewingGrnId] = useState<string | null>(null);

  // ── GRN API hooks ──────────────────────────────────────────────────────
  const createGrnMutation = useCreateGrn();
  const confirmGrnMutation = useConfirmGrn();
  const rejectGrnMutation = useRejectGrn();
  const deleteGrnMutation = useDeleteGrn();
  const { data: grnHistoryData, isLoading: grnHistoryLoading } = useGrns({
    page: historyPage,
    limit: PAGE_SIZE,
    search: historySearch || undefined,
    status: historyStatusFilter === "all" ? undefined : historyStatusFilter,
  });
  const { data: viewingGrnData } = useGrnDetail(viewingGrnId);

  // ── GRN items helpers ─────────────────────────────────────────────────────
  const removeGrnRow = (id: string) => {
    setGrnItems(r => r.filter(x => x.id !== id));
    toast.success(t("inventory.toast.grnItemRemoved"));
  };

  const updateGrnRow = (id: string, field: keyof GRNItem, value: string | number) =>
    setGrnItems(r => r.map(x => x.id === id ? { ...x, [field]: value } : x));

  const grnTotal = grnItems.reduce((acc, r) => acc + r.qty * r.unitCost, 0);

  // Add row from Mode A (Combobox single-pick)
  const handlePickProduct = (product: InventoryItem) => {
    setGrnItems(rows => [
      ...rows,
      {
        id: `row${Date.now()}`,
        productId: product.productId,
        variantId: "",
        qty: 1,
        unitCost: product.costPrice ?? 0,
      },
    ]);
    toast.success(t("inventory.toast.grnItemAdded"));
  };

  // Add rows from Mode B (Bulk Dialog multi-pick)
  const handleBulkAdd = (products: InventoryItem[]) => {
    setGrnItems(rows => [
      ...rows,
      ...products.map((p, idx) => ({
        id: `row${Date.now()}-${idx}-${p.productId}`,
        productId: p.productId,
        variantId: "",
        qty: 1,
        unitCost: p.costPrice ?? 0,
      })),
    ]);
    toast.success(t("inventory.toast.grnItemsAdded", { count: products.length }));
  };

  // Add row from Mode C (Quick Add Product)
  const handleQuickAddCreated = (newProduct: { id: string; name: string; costPrice?: number }) => {
    setGrnItems(rows => [
      ...rows,
      {
        id: `row${Date.now()}`,
        productId: newProduct.id,
        variantId: "",
        qty: 1,
        unitCost: newProduct.costPrice ?? 0,
      },
    ]);
    toast.success(t("inventory.toast.grnItemAdded"));
  };

  // Submit validation: must have supplier + at least 1 item; variant products must have variantId
  const grnCanSubmit = !!grnSupplier && grnItems.length > 0 && grnItems.every(r => {
    if (!r.productId || r.qty <= 0) return false;
    const p = allProducts.find(x => x.productId === r.productId);
    if (p?.hasVariants && !r.variantId) return false;
    return true;
  });

  const handleSubmitGrn = async () => {
    const validItems = grnItems.filter(r => r.productId && r.qty > 0);
    if (!validItems.length) return;

    createGrnMutation.mutate(
      {
        supplierId: grnSupplier,
        receiptDate: grnDate ? grnDate.toISOString() : new Date().toISOString(),
        referenceNumber: grnReference || undefined,
        notes: grnNotes || undefined,
        items: validItems.map(r => ({
          productId: r.productId,
          variantId: r.variantId || undefined,
          quantity: r.qty,
          unitCost: r.unitCost,
        })),
      },
      {
        onSuccess: () => {
          setGrnItems([]);
          setGrnSupplier(""); setGrnReference(""); setGrnNotes("");
          toast.success(t("inventory.toast.grnCreated"));
        },
        onError: (err) => {
          toast.error(getErrorMessage(err));
        },
      }
    );
  };

  // ── Reject GRN ───────────────────────────────────────────────────────────
  const handleReject = () => {
    if (!rejectingId || !rejectReason.trim()) return;
    rejectGrnMutation.mutate(
      { id: rejectingId, reason: rejectReason.trim() },
      {
        onSuccess: () => {
          setRejectOpen(false);
          setRejectReason("");
          setRejectingId(null);
          setViewingGrnId(null);
          toast.success(t("inventory.toast.grnRejected"));
        },
        onError: (err) => toast.error(getErrorMessage(err)),
      }
    );
  };

  // ── Inline adjust ─────────────────────────────────────────────────────────
  const startAdjust = (id: string) => { setAdjustingId(id); setAdjustQty(0); setSelectedVariantId(""); };
  const confirmAdjust = () => {
    if (adjustingId === null) return;
    const item = stockItems.find(i => i.id === adjustingId);
    if (!item) return;

    const type = adjustQty > 0 ? "IMPORT" as const : adjustQty < 0 ? "EXPORT" as const : "ADJUSTMENT" as const;
    adjustMutation.mutate(
      {
        productId: item.productId,
        variantId: selectedVariantId || undefined,
        type,
        quantity: Math.abs(adjustQty),
        reason: "Điều chỉnh tồn kho thủ công",
      },
      {
        onSuccess: () => { setAdjustingId(null); setSelectedVariantId(""); toast.success(t("inventory.toast.stockUpdated")); },
        onError: (err) => { toast.error(getErrorMessage(err)); },
      }
    );
  };

  const grnHistoryItems = grnHistoryData?.data ?? [];
  const grnHistoryTotal = grnHistoryData?.pagination?.total ?? 0;
  const grnHistoryPages = grnHistoryData?.pagination?.totalPages ?? 1;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("inventory.heading")}</h1>
          <Badge variant="secondary" className="font-normal">
            {inventoryLoading ? "..." : `${totalSKUs} SKU`}
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="stock">
        <TabsList className="mb-2">
          <TabsTrigger value="stock">{t("inventory.tabOverview")}</TabsTrigger>
          <TabsTrigger value="grn">{t("inventory.tabGrn")}</TabsTrigger>
          <TabsTrigger value="history">{t("inventory.tabHistory")}</TabsTrigger>
        </TabsList>

        {/* ══════════════════════════════════════════════════
            TAB 1 — STOCK OVERVIEW
        ══════════════════════════════════════════════════ */}
        <TabsContent value="stock" className="space-y-5">

          {/* KPI Cards */}
          {inventoryLoading || statsLoading ? (
            <KpiSkeleton />
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-lg border border-border bg-card p-4 space-y-1">
                <div className="flex items-center gap-2 text-muted-foreground text-sm"><Package size={15} /> {t("inventory.kpiTotalSku")}</div>
                <p className="text-2xl font-bold text-foreground">{totalSKUs}</p>
              </div>
              <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 space-y-1">
                <div className="flex items-center gap-2 text-yellow-700 text-sm"><AlertTriangle size={15} /> {t("inventory.kpiLowStock")}</div>
                <p className="text-2xl font-bold text-yellow-700">{lowStockCount}</p>
                <p className="text-xs text-yellow-600">{t("inventory.kpiLowStockHelp")}</p>
              </div>
              <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 space-y-1">
                <div className="flex items-center gap-2 text-destructive text-sm"><TrendingDown size={15} /> {t("inventory.kpiOutOfStock")}</div>
                <p className="text-2xl font-bold text-destructive">{outOfStockCount}</p>
                <p className="text-xs text-destructive/70">{t("inventory.kpiOutOfStockHelp")}</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4 space-y-1">
                <div className="flex items-center gap-2 text-muted-foreground text-sm"><DollarSign size={15} /> {t("inventory.kpiStockValue")}</div>
                <p className="text-lg font-bold text-foreground">{formatVND(totalValue)}</p>
                <p className="text-xs text-muted-foreground">{t("inventory.kpiStockValueHelp")}</p>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder={t("inventory.searchPlaceholder")} className="pl-9" value={search} onChange={e => { setSearch(e.target.value); setStockPage(1); }} />
            </div>
            <Select value={effectiveCategoryId} onValueChange={v => { setFilterCategoryId(v); setStockPage(1); }}>
              <SelectTrigger className="w-44"><SelectValue placeholder={t("inventory.allCategories")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="All">{t("inventory.allCategories")}</SelectItem>
                {categoriesData?.filter(c => c.isActive).map(cat => (
                  <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setStockPage(1); }}>
              <SelectTrigger className="w-44"><SelectValue placeholder={t("inventory.allStatuses")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="All">{t("inventory.statusAll")}</SelectItem>
                <SelectItem value="In Stock">{t("inventory.statusInStock")}</SelectItem>
                <SelectItem value="Low Stock">{t("inventory.statusLowStock")}</SelectItem>
                <SelectItem value="Out of Stock">{t("inventory.statusOutOfStock")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Stock Table */}
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>{t("inventory.colProduct")}</TableHead>
                  <TableHead className="text-right">{t("inventory.colStock")}</TableHead>
                  <TableHead className="text-right">{t("inventory.colMinStock")}</TableHead>
                  <TableHead>{t("inventory.colStatus")}</TableHead>
                  <TableHead className="text-right">{t("inventory.colAdjust")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventoryLoading ? (
                  <StockTableSkeleton />
                ) : stockItems.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-10">{t("inventory.empty")}</TableCell></TableRow>
                ) : stockItems.map(item => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <p className="font-medium text-foreground">{item.productName}</p>
                      <p className="text-xs text-muted-foreground font-mono">{item.sku}</p>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={cn("font-semibold", item.stockQuantity === 0 ? "text-destructive" : item.stockQuantity < item.minStockLevel ? "text-yellow-600" : "text-green-600")}>
                        {item.stockQuantity}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">{item.minStockLevel}</TableCell>
                    <TableCell><StatusBadge item={item} /></TableCell>
                    <TableCell className="text-right">
                      {adjustingId === item.id ? (
                        <div className="flex flex-col items-end gap-1.5">
                          {item.hasVariants && (
                            <Select value={selectedVariantId} onValueChange={setSelectedVariantId}>
                              <SelectTrigger className="h-7 w-52 text-xs">
                                <SelectValue placeholder="Chọn biến thể..." />
                              </SelectTrigger>
                              <SelectContent>
                                {variantsForAdjust?.map(v => (
                                  <SelectItem key={v.id} value={v.id}>
                                    {v.sku} — Tồn: {v.stockQuantity}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                          <div className="flex items-center gap-1">
                            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setAdjustQty(q => q - 1)}><Minus size={12} /></Button>
                            <Input
                              type="number" value={adjustQty}
                              onChange={e => setAdjustQty(Number(e.target.value))}
                              className="h-7 w-14 text-center text-sm px-1"
                            />
                            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setAdjustQty(q => q + 1)}><Plus size={12} /></Button>
                            <Button
                              size="icon"
                              className="h-7 w-7 bg-green-600 hover:bg-green-700 text-white border-0"
                              onClick={confirmAdjust}
                              disabled={adjustMutation.isPending || adjustQty === 0 || (item.hasVariants && !selectedVariantId)}
                            >
                              {adjustMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setAdjustingId(null)}><X size={12} /></Button>
                          </div>
                        </div>
                      ) : (
                        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => startAdjust(item.id)}>{t("inventory.adjustButton")}</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <AdminPagination
            page={stockPage}
            totalPages={stockPages}
            totalCount={totalSKUs}
            pageSize={PAGE_SIZE}
            onPageChange={setStockPage}
          />
        </TabsContent>

        {/* ══════════════════════════════════════════════════
            TAB 2 — CREATE GRN
        ══════════════════════════════════════════════════ */}
        <TabsContent value="grn" className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 space-y-6">
            <h2 className="font-semibold text-foreground text-base">{t("inventory.grn.createTitle")}</h2>

            <div className="rounded-md border border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30 px-4 py-3 text-sm text-blue-800 dark:text-blue-300">
              {t("inventory.grn.bannerDraftNotice")}
            </div>

            {/* GRN Header Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">{t("inventory.grn.supplierLabel")} <span className="text-destructive">*</span></label>
                <Select value={grnSupplier} onValueChange={setGrnSupplier}>
                  <SelectTrigger><SelectValue placeholder={t("inventory.grn.supplierPlaceholder")} /></SelectTrigger>
                  <SelectContent>
                    {suppliersLoading ? (
                      <div className="p-2"><Skeleton className="h-4 w-full" /></div>
                    ) : suppliers.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">{t("inventory.grn.dateLabel")} <span className="text-destructive">*</span></label>
                <Popover open={grnDateOpen} onOpenChange={setGrnDateOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !grnDate && "text-muted-foreground")}>
                      <CalendarIcon size={15} className="mr-2" />
                      {grnDate ? format(grnDate, "dd/MM/yyyy") : t("inventory.grn.datePlaceholder")}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={grnDate} onSelect={d => { setGrnDate(d); setGrnDateOpen(false); }} className="p-3 pointer-events-auto" initialFocus />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">{t("inventory.grn.refCodeLabel")}</label>
                <Input placeholder={t("inventory.grn.refCodePlaceholder")} value={grnReference} onChange={e => setGrnReference(e.target.value)} />
                <p className="text-xs text-muted-foreground">{t("inventory.grn.refCodeHelp")}</p>
              </div>
            </div>

            {/* Items section: Picker + Table */}
            <div className="space-y-3">
              <p className="text-sm font-medium text-foreground">{t("inventory.grn.productsLabel")}</p>

              {/* 3 modes thêm sản phẩm */}
              <div className="flex flex-wrap items-center gap-2">
                <ProductPickerCombobox includeDraft={includeDraft} onSelect={handlePickProduct} />
                <Button variant="outline" onClick={() => setBulkPickerOpen(true)} className="gap-1.5">
                  <List size={14} /> {t("inventory.grn.browseListButton")}
                </Button>
                <Button variant="outline" onClick={() => setQuickAddOpen(true)} className="gap-1.5">
                  <Plus size={14} /> Tạo sản phẩm mới
                </Button>
              </div>

              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer w-fit">
                <Checkbox checked={includeDraft} onCheckedChange={(v) => setIncludeDraft(!!v)} />
                Hiển thị cả sản phẩm Nháp (DRAFT) trong tìm kiếm
              </label>

              {/* Items Table */}
              <div className="rounded-md border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead>{t("inventory.grn.colProduct")}</TableHead>
                      <TableHead className="w-56">{t("inventory.grn.colVariant")}</TableHead>
                      <TableHead className="w-24 text-right">{t("inventory.grn.colQty")}</TableHead>
                      <TableHead className="w-36 text-right">{t("inventory.grn.colUnitPrice")}</TableHead>
                      <TableHead className="w-36 text-right">{t("inventory.grn.colTotal")}</TableHead>
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {grnItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground text-sm py-10">
                          Chưa có sản phẩm nào — sử dụng các nút phía trên để thêm sản phẩm vào phiếu nhập
                        </TableCell>
                      </TableRow>
                    ) : grnItems.map(row => {
                      const product = allProducts.find(p => p.productId === row.productId);
                      return (
                        <TableRow key={row.id}>
                          <TableCell>
                            <p className="font-medium text-sm">{product?.productName ?? "—"}</p>
                            {product?.sku && (
                              <p className="text-xs text-muted-foreground font-mono">{product.sku}</p>
                            )}
                          </TableCell>
                          <TableCell>
                            <GrnVariantCell row={row} allProducts={allProducts} onUpdate={updateGrnRow} />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number" min={1}
                              className="h-8 text-sm text-right"
                              value={row.qty}
                              onChange={e => updateGrnRow(row.id, "qty", Math.max(1, Number(e.target.value)))}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number" min={0}
                              className="h-8 text-sm text-right"
                              value={row.unitCost}
                              onChange={e => updateGrnRow(row.id, "unitCost", Math.max(0, Number(e.target.value)))}
                            />
                          </TableCell>
                          <TableCell className="text-right text-sm font-medium">
                            {formatVND(row.qty * row.unitCost)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost" size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              onClick={() => removeGrnRow(row.id)}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Notes + Total */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">{t("inventory.grn.notesLabel")}</label>
                <Textarea placeholder={t("inventory.grn.notesPlaceholder")} value={grnNotes} onChange={e => setGrnNotes(e.target.value)} rows={3} />
              </div>
              <div className="flex flex-col justify-end">
                <div className="rounded-lg border border-border bg-muted/30 p-4 text-right">
                  <p className="text-sm text-muted-foreground mb-1">{t("inventory.grn.totalValue")}</p>
                  <p className="text-2xl font-bold text-foreground">{formatVND(grnTotal)}</p>
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="flex justify-end">
              <Button
                onClick={handleSubmitGrn}
                disabled={createGrnMutation.isPending || !grnCanSubmit}
                className="bg-[hsl(var(--brand))] hover:bg-[hsl(var(--brand)/0.85)] text-white border-0 gap-2"
              >
                {createGrnMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : null}
                {createGrnMutation.isPending ? t("inventory.grn.creating") : t("inventory.grn.createButton")}
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* ══════════════════════════════════════════════════
            TAB 3 — GRN HISTORY
        ══════════════════════════════════════════════════ */}
        <TabsContent value="history" className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="relative max-w-xs flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder={t("inventory.grn.searchPlaceholder")} className="pl-9" value={historySearch} onChange={e => { setHistorySearch(e.target.value); setHistoryPage(1); }} />
            </div>
            <Select value={historyStatusFilter} onValueChange={(v) => { setHistoryStatusFilter(v); setHistoryPage(1); }}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder={t("inventory.grn.historyFilterAll")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("inventory.grn.historyFilterAll")}</SelectItem>
                <SelectItem value="DRAFT">{t("inventory.grn.statusDraft")}</SelectItem>
                <SelectItem value="CONFIRMED">{t("inventory.grn.statusConfirmed")}</SelectItem>
                <SelectItem value="REJECTED">{t("inventory.grn.statusRejected")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>{t("inventory.grn.listColCode")}</TableHead>
                  <TableHead>{t("inventory.grn.listColDate")}</TableHead>
                  <TableHead>{t("inventory.grn.listColSupplier")}</TableHead>
                  <TableHead className="text-right">{t("inventory.grn.listColProducts")}</TableHead>
                  <TableHead className="text-right">{t("inventory.grn.listColTotal")}</TableHead>
                  <TableHead>{t("inventory.grn.listColCreatedBy")}</TableHead>
                  <TableHead>{t("inventory.grn.listColApprover")}</TableHead>
                  <TableHead>{t("inventory.grn.listColStatus")}</TableHead>
                  <TableHead className="text-right">{t("inventory.grn.listColActions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {grnHistoryLoading ? (
                  <StockTableSkeleton />
                ) : grnHistoryItems.length === 0 ? (
                  <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-10">{t("inventory.grn.listEmpty")}</TableCell></TableRow>
                ) : grnHistoryItems.map((g: GrnListItem) => {
                  const canDeleteThis = (g.status === "DRAFT" || g.status === "REJECTED") && can("grn:delete");
                  return (
                  <TableRow key={g.id}>
                    <TableCell className="font-mono font-semibold text-sm">{g.grnCode}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{format(new Date(g.receiptDate), "dd/MM/yyyy")}</TableCell>
                    <TableCell className="font-medium">{g.supplier.name}</TableCell>
                    <TableCell className="text-right">{g._count.items}</TableCell>
                    <TableCell className="text-right font-medium">{formatVND(Number(g.totalCost))}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{g.staff.firstName} {g.staff.lastName}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {g.confirmedBy ? `${g.confirmedBy.firstName} ${g.confirmedBy.lastName}` : "—"}
                    </TableCell>
                    <TableCell><GrnStatusBadge status={g.status} /></TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={() => setViewingGrnId(g.id)}>
                        <Eye size={13} /> {t("inventory.grn.viewButton")}
                      </Button>
                      {g.status === "DRAFT" && (
                        <>
                          {can("grn:approve") ? (
                            <Button
                              size="sm" className="h-7 text-xs gap-1.5 bg-green-600 hover:bg-green-700 text-white border-0"
                              onClick={() => setConfirmingGrnId(g.id)}
                            >
                              <Check size={13} />
                              {t("inventory.grn.confirmButton")}
                            </Button>
                          ) : (
                            <Badge variant="outline" className="h-7 px-2 text-xs font-normal text-amber-700 border-amber-300 bg-amber-50 dark:text-amber-400 dark:border-amber-800 dark:bg-amber-950/30">
                              {t("inventory.grn.pendingApprovalBadge")}
                            </Badge>
                          )}
                        </>
                      )}
                      {canDeleteThis && (
                        <Button
                          variant="ghost" size="sm" className="h-7 text-xs gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10"
                          disabled={deleteGrnMutation.isPending}
                          onClick={() => setDeleteGrnId(g.id)}
                        >
                          {deleteGrnMutation.isPending ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                          {t("inventory.grn.deleteButton")}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <AdminPagination
            page={historyPage}
            totalPages={grnHistoryPages}
            totalCount={grnHistoryTotal}
            pageSize={PAGE_SIZE}
            onPageChange={setHistoryPage}
          />
        </TabsContent>
      </Tabs>

      {/* ── GRN Detail Dialog ── */}
      <Dialog open={!!viewingGrnId} onOpenChange={() => setViewingGrnId(null)}>
        <DialogContent className="max-w-2xl p-0 gap-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
            <DialogTitle className="flex items-center gap-3">
              {viewingGrnData?.grnCode}
              {viewingGrnData && <GrnStatusBadge status={viewingGrnData.status} />}
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[65vh]">
          {viewingGrnData ? (
            <div className="px-6 py-5 space-y-4 text-sm">
              <div className="grid grid-cols-3 gap-4 text-muted-foreground">
                <div><span className="text-foreground font-medium">{t("inventory.grn.dialogSupplier")}</span><br />{viewingGrnData.supplier.name}</div>
                <div><span className="text-foreground font-medium">{t("inventory.grn.dialogDate")}</span><br />{format(new Date(viewingGrnData.receiptDate), "dd/MM/yyyy")}</div>
                <div><span className="text-foreground font-medium">{t("inventory.grn.dialogRefCode")}</span><br />{viewingGrnData.referenceNumber ?? "\u2014"}</div>
              </div>

              <div className="rounded-md border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead>{t("inventory.grn.colProduct")}</TableHead>
                      <TableHead>{t("inventory.grn.colVariant")}</TableHead>
                      <TableHead className="text-right">{t("inventory.grn.colOrderedQty")}</TableHead>
                      {viewingGrnData.status === "CONFIRMED" && (
                        <TableHead className="text-right">{t("inventory.grn.colReceivedHeader")}</TableHead>
                      )}
                      <TableHead className="text-right">{t("inventory.grn.colUnitPrice")}</TableHead>
                      <TableHead className="text-right">{t("inventory.grn.colTotal")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewingGrnData.items.map((item, idx) => {
                      const recv = item.receivedQuantity ?? null;
                      const isVariance = recv !== null && recv !== item.quantity;
                      const lineQty = recv ?? item.quantity;
                      return (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{item.product.name}</TableCell>
                          <TableCell className="text-muted-foreground">{item.variant?.sku || "\u2014"}</TableCell>
                          <TableCell className="text-right">{item.quantity}</TableCell>
                          {viewingGrnData.status === "CONFIRMED" && (
                            <TableCell className="text-right">
                              <span className={isVariance ? "font-medium text-amber-700 dark:text-amber-400" : ""}>
                                {recv ?? "\u2014"}
                              </span>
                              {isVariance && (
                                <Badge
                                  variant="outline"
                                  className="ml-2 text-xs text-amber-700 border-amber-300 bg-amber-50 dark:text-amber-400 dark:border-amber-800 dark:bg-amber-950/30"
                                >
                                  {t("inventory.grn.varianceBadge")}
                                </Badge>
                              )}
                            </TableCell>
                          )}
                          <TableCell className="text-right">{formatVND(Number(item.unitCost))}</TableCell>
                          <TableCell className="text-right font-medium">{formatVND(lineQty * Number(item.unitCost))}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {viewingGrnData.notes && (
                <div className="rounded-md bg-muted/30 px-4 py-3 text-muted-foreground">
                  <p className="text-foreground font-medium mb-1">{t("inventory.grn.dialogNotes")}</p>
                  {viewingGrnData.notes}
                </div>
              )}

              {viewingGrnData.status === "CONFIRMED" && (
                <div className="rounded-md border border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950/20 px-4 py-3">
                  <p className="text-xs text-muted-foreground mb-0.5">{t("inventory.grn.detailApprovedBy")}</p>
                  <p className="text-sm font-medium text-foreground">
                    {viewingGrnData.confirmedBy
                      ? `${viewingGrnData.confirmedBy.firstName} ${viewingGrnData.confirmedBy.lastName}`
                      : "—"}
                    {viewingGrnData.confirmedAt && (
                      <span className="text-muted-foreground font-normal ml-2">
                        · {format(new Date(viewingGrnData.confirmedAt), "dd/MM/yyyy HH:mm")}
                      </span>
                    )}
                  </p>
                </div>
              )}

              {viewingGrnData.status === "REJECTED" && (
                <div className="rounded-md border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20 px-4 py-3 space-y-1">
                  <p className="text-xs text-muted-foreground">{t("inventory.grn.detailRejectedBy")}</p>
                  <p className="text-sm font-medium text-red-800 dark:text-red-300">
                    {viewingGrnData.rejectedBy
                      ? `${viewingGrnData.rejectedBy.firstName} ${viewingGrnData.rejectedBy.lastName}`
                      : "—"}
                    {viewingGrnData.rejectedAt && (
                      <span className="font-normal ml-2">
                        · {format(new Date(viewingGrnData.rejectedAt), "dd/MM/yyyy HH:mm")}
                      </span>
                    )}
                  </p>
                  {viewingGrnData.rejectedReason && (
                    <p className="text-sm text-red-700 dark:text-red-400">
                      <span className="font-medium">{t("inventory.grn.detailRejectedReason")}:</span> {viewingGrnData.rejectedReason}
                    </p>
                  )}
                </div>
              )}

              <div className="flex justify-end">
                <div className="rounded-lg border border-border bg-muted/30 px-6 py-3 text-right">
                  <p className="text-xs text-muted-foreground mb-0.5">{t("inventory.grn.dialogTotal")}</p>
                  <p className="text-xl font-bold text-foreground">{formatVND(Number(viewingGrnData.totalCost))}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex justify-center py-8"><Loader2 size={24} className="animate-spin text-muted-foreground" /></div>
          )}
          </ScrollArea>
          <DialogFooter className="px-6 py-4 border-t border-border">
            {viewingGrnData?.status === "DRAFT" && can("grn:reject") && (
              <Button
                variant="destructive"
                onClick={() => {
                  setRejectingId(viewingGrnData.id);
                  setRejectOpen(true);
                }}
              >
                {t("inventory.grn.rejectButton")}
              </Button>
            )}
            <Button variant="outline" onClick={() => setViewingGrnId(null)}>{t("inventory.grn.closeButton")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete GRN Confirmation Dialog ── */}
      <AlertDialog open={!!deleteGrnId} onOpenChange={(o) => !o && setDeleteGrnId(null)}>
        <AlertDialogContent className="!rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-sans font-light">
              {t("inventory.grn.deleteDialogTitle", {
                code: grnHistoryItems.find(g => g.id === deleteGrnId)?.grnCode ?? "",
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("inventory.grn.deleteDialogDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none font-light">
              {t("inventory.grn.deleteDialogCancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteGrnMutation.isPending}
              onClick={() => {
                if (!deleteGrnId) return;
                deleteGrnMutation.mutate(deleteGrnId, {
                  onSuccess: () => { setDeleteGrnId(null); toast.success(t("inventory.toast.grnDeleted")); },
                  onError: (err) => toast.error(getErrorMessage(err)),
                });
              }}
              className="rounded-none font-light bg-destructive hover:bg-destructive/90"
            >
              {deleteGrnMutation.isPending
                ? <><Loader2 size={14} className="animate-spin mr-2" />{t("inventory.grn.deleting")}</>
                : t("inventory.grn.deleteDialogConfirm")
              }
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Product Browser Dialog (Mode B) ── */}
      <GrnProductBrowserDialog
        open={bulkPickerOpen}
        onOpenChange={setBulkPickerOpen}
        onConfirm={handleBulkAdd}
      />

      {/* ── Quick Add Product Dialog (Mode C) ── */}
      <QuickAddProductDialog
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        onCreated={handleQuickAddCreated}
      />

      {/* ── Confirm GRN Dialog (received quantity) ── */}
      <ConfirmGrnDialog
        open={!!confirmingGrnId}
        onOpenChange={(v) => { if (!v) setConfirmingGrnId(null); }}
        grnId={confirmingGrnId}
        isPending={confirmGrnMutation.isPending}
        onConfirm={(receivedItems: ConfirmGrnReceivedItem[]) => {
          if (!confirmingGrnId) return;
          confirmGrnMutation.mutate(
            { id: confirmingGrnId, payload: { receivedItems } },
            {
              onSuccess: () => {
                setConfirmingGrnId(null);
                toast.success(t("inventory.toast.grnConfirmed"));
              },
              onError: (err) => toast.error(getErrorMessage(err)),
            }
          );
        }}
      />

      {/* ── Reject GRN Dialog ── */}
      <Dialog open={rejectOpen} onOpenChange={(v) => {
        if (!v) { setRejectOpen(false); setRejectReason(""); setRejectingId(null); }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("inventory.grn.rejectDialogTitle")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{t("inventory.grn.rejectDialogDesc")}</p>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("inventory.grn.rejectReasonLabel")}</label>
            <Textarea
              placeholder={t("inventory.grn.rejectReasonPlaceholder")}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setRejectOpen(false); setRejectReason(""); setRejectingId(null); }}>
              Huỷ
            </Button>
            <Button
              variant="destructive"
              disabled={!rejectReason.trim() || rejectGrnMutation.isPending}
              onClick={handleReject}
            >
              {rejectGrnMutation.isPending
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : t("inventory.grn.rejectSubmitButton")
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
