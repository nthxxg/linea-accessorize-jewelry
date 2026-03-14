import { useState, useMemo } from "react";
import { format } from "date-fns";
import {
  Search, Plus, Minus, Check, X, Loader2, Eye, Package,
  AlertTriangle, TrendingDown, DollarSign, ChevronLeft, ChevronRight,
  CalendarIcon, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  useInventory,
  useLowStock,
  useCreateInventoryTransaction,
  useAdminSuppliers,
} from "@/hooks/useAdminQueries";
import type { InventoryItem } from "@/services/adminService";

// ─── Types ────────────────────────────────────────────────────────────────────

interface GRNItem {
  id: string; productId: string; variantLabel: string;
  qty: number; unitCost: number;
}

interface GRN {
  id: string; grnNumber: string; supplierId: string; supplierName: string;
  date: string; referenceNumber?: string; items: GRNItem[];
  totalCost: number; notes?: string; status: "draft" | "confirmed"; createdBy: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const vnd = (n: number) => `₫${n.toLocaleString("en-US")}`;

const stockStatus = (item: InventoryItem) => {
  if (item.stockQuantity === 0) return "out";
  if (item.stockQuantity < item.minStockLevel) return "low";
  return "in";
};

const StatusBadge = ({ item }: { item: InventoryItem }) => {
  const s = stockStatus(item);
  if (s === "out") return <Badge className="bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/10">Out of Stock</Badge>;
  if (s === "low") return <Badge className="bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-50">Low Stock</Badge>;
  return <Badge className="bg-green-50 text-green-700 border-green-200 hover:bg-green-50">In Stock</Badge>;
};

const GrnStatusBadge = ({ status }: { status: "draft" | "confirmed" }) =>
  status === "confirmed"
    ? <Badge className="bg-green-50 text-green-700 border-green-200 hover:bg-green-50">Confirmed</Badge>
    : <Badge variant="secondary">Draft</Badge>;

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
  // ── Stock tab state ──────────────────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [stockPage, setStockPage] = useState(1);
  const [adjustingId, setAdjustingId] = useState<string | null>(null);
  const [adjustQty, setAdjustQty] = useState(0);

  // ── API hooks ──────────────────────────────────────────────────────────
  const { data: inventoryData, isLoading: inventoryLoading } = useInventory({
    page: stockPage,
    limit: PAGE_SIZE,
    search: search || undefined,
  });
  const { data: lowStockData, isLoading: lowStockLoading } = useLowStock();
  const { data: suppliersData, isLoading: suppliersLoading } = useAdminSuppliers({ limit: 100 });
  const adjustMutation = useCreateInventoryTransaction();

  const stockItems = inventoryData?.data ?? [];
  const totalSKUs = inventoryData?.pagination?.total ?? 0;
  const stockPages = inventoryData?.pagination?.totalPages ?? 1;

  const lowStockItems = lowStockData ?? [];
  const lowStockCount = lowStockItems.filter(i => i.stockQuantity > 0 && i.stockQuantity < i.minStockLevel).length;
  const outOfStockCount = lowStockItems.filter(i => i.stockQuantity === 0).length;
  const totalValue = stockItems.reduce((acc, i) => acc + i.stockQuantity * 1200000, 0); // est. cost value

  const suppliers = suppliersData?.data ?? [];

  // ── Filtered stock (status filter is client-side on current page) ──────
  const filteredStock = useMemo(() => {
    return stockItems.filter(i => {
      const s = stockStatus(i);
      const matchStatus =
        statusFilter === "All" ||
        (statusFilter === "In Stock" && s === "in") ||
        (statusFilter === "Low Stock" && s === "low") ||
        (statusFilter === "Out of Stock" && s === "out");
      return matchStatus;
    });
  }, [stockItems, statusFilter]);

  // ── GRN form state ───────────────────────────────────────────────────────
  const [grnSupplier, setGrnSupplier] = useState("");
  const [grnDate, setGrnDate] = useState<Date | undefined>(new Date());
  const [grnDateOpen, setGrnDateOpen] = useState(false);
  const [grnReference, setGrnReference] = useState("");
  const [grnNotes, setGrnNotes] = useState("");
  const [grnItems, setGrnItems] = useState<GRNItem[]>([
    { id: "row1", productId: "", variantLabel: "", qty: 1, unitCost: 0 },
  ]);
  const [submittingGrn, setSubmittingGrn] = useState(false);

  // ── History tab state (client-side for now) ────────────────────────────
  const [grnHistory, setGrnHistory] = useState<GRN[]>([]);
  const [historySearch, setHistorySearch] = useState("");
  const [viewingGrn, setViewingGrn] = useState<GRN | null>(null);

  // ── GRN items helpers ─────────────────────────────────────────────────────
  const addGrnRow = () =>
    setGrnItems(r => [...r, { id: `row${Date.now()}`, productId: "", variantLabel: "", qty: 1, unitCost: 0 }]);

  const removeGrnRow = (id: string) => setGrnItems(r => r.filter(x => x.id !== id));

  const updateGrnRow = (id: string, field: keyof GRNItem, value: string | number) =>
    setGrnItems(r => r.map(x => x.id === id ? { ...x, [field]: value } : x));

  const grnTotal = grnItems.reduce((acc, r) => acc + r.qty * r.unitCost, 0);

  const handleSubmitGrn = async () => {
    setSubmittingGrn(true);
    try {
      // Create inventory transactions for each GRN item (stock IN)
      const txPromises = grnItems
        .filter(r => r.productId && r.qty > 0)
        .map(r =>
          adjustMutation.mutateAsync({
            productId: r.productId,
            type: "IN",
            quantity: r.qty,
            reason: `GRN receipt${grnReference ? ` (${grnReference})` : ""}`,
          })
        );
      await Promise.all(txPromises);

      // Record GRN locally
      const supplierObj = suppliers.find(s => s.id === grnSupplier);
      const newGrn: GRN = {
        id: `g${Date.now()}`,
        grnNumber: `GRN-2026-${String(grnHistory.length + 1).padStart(3, "0")}`,
        supplierId: grnSupplier,
        supplierName: supplierObj?.name ?? "Unknown",
        date: grnDate ? format(grnDate, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd"),
        referenceNumber: grnReference || undefined,
        items: grnItems,
        totalCost: grnTotal,
        notes: grnNotes || undefined,
        status: "draft",
        createdBy: "Admin",
      };
      setGrnHistory(h => [newGrn, ...h]);
      setGrnItems([{ id: "row1", productId: "", variantLabel: "", qty: 1, unitCost: 0 }]);
      setGrnSupplier(""); setGrnReference(""); setGrnNotes("");
    } finally {
      setSubmittingGrn(false);
    }
  };

  // ── Inline adjust ─────────────────────────────────────────────────────────
  const startAdjust = (id: string) => { setAdjustingId(id); setAdjustQty(0); };
  const confirmAdjust = () => {
    if (adjustingId === null) return;
    const item = stockItems.find(i => i.id === adjustingId);
    if (!item) return;

    const type = adjustQty > 0 ? "IN" as const : adjustQty < 0 ? "OUT" as const : "ADJUSTMENT" as const;
    adjustMutation.mutate(
      {
        productId: item.productId,
        type,
        quantity: Math.abs(adjustQty),
        reason: "Manual stock adjustment",
      },
      { onSuccess: () => setAdjustingId(null) }
    );
  };

  // ── History filter ────────────────────────────────────────────────────────
  const filteredHistory = useMemo(() => {
    const q = historySearch.toLowerCase();
    return grnHistory.filter(g => !q || g.grnNumber.toLowerCase().includes(q) || g.supplierName.toLowerCase().includes(q));
  }, [grnHistory, historySearch]);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Inventory</h1>
          <Badge variant="secondary" className="font-normal">
            {inventoryLoading ? "..." : `${totalSKUs} SKUs`}
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="stock">
        <TabsList className="mb-2">
          <TabsTrigger value="stock">Stock Overview</TabsTrigger>
          <TabsTrigger value="grn">Goods Receipt (GRN)</TabsTrigger>
          <TabsTrigger value="history">GRN History</TabsTrigger>
        </TabsList>

        {/* ══════════════════════════════════════════════════
            TAB 1 — STOCK OVERVIEW
        ══════════════════════════════════════════════════ */}
        <TabsContent value="stock" className="space-y-5">

          {/* KPI Cards */}
          {inventoryLoading || lowStockLoading ? (
            <KpiSkeleton />
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-lg border border-border bg-card p-4 space-y-1">
                <div className="flex items-center gap-2 text-muted-foreground text-sm"><Package size={15} /> Total SKUs</div>
                <p className="text-2xl font-bold text-foreground">{totalSKUs}</p>
              </div>
              <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 space-y-1">
                <div className="flex items-center gap-2 text-yellow-700 text-sm"><AlertTriangle size={15} /> Low Stock</div>
                <p className="text-2xl font-bold text-yellow-700">{lowStockCount}</p>
                <p className="text-xs text-yellow-600">Below threshold</p>
              </div>
              <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 space-y-1">
                <div className="flex items-center gap-2 text-destructive text-sm"><TrendingDown size={15} /> Out of Stock</div>
                <p className="text-2xl font-bold text-destructive">{outOfStockCount}</p>
                <p className="text-xs text-destructive/70">Needs reorder</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4 space-y-1">
                <div className="flex items-center gap-2 text-muted-foreground text-sm"><DollarSign size={15} /> Inventory Value</div>
                <p className="text-lg font-bold text-foreground">{vnd(totalValue)}</p>
                <p className="text-xs text-muted-foreground">Est. cost value</p>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search by name or SKU..." className="pl-9" value={search} onChange={e => { setSearch(e.target.value); setStockPage(1); }} />
            </div>
            <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setStockPage(1); }}>
              <SelectTrigger className="w-44"><SelectValue placeholder="All Statuses" /></SelectTrigger>
              <SelectContent>
                {["All", "In Stock", "Low Stock", "Out of Stock"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Stock Table */}
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>Product / SKU</TableHead>
                  <TableHead className="text-right">Current Stock</TableHead>
                  <TableHead className="text-right">Min Threshold</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Adjust</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventoryLoading ? (
                  <StockTableSkeleton />
                ) : filteredStock.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-10">No items found.</TableCell></TableRow>
                ) : filteredStock.map(item => (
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
                        <div className="flex items-center justify-end gap-1">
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
                            disabled={adjustMutation.isPending || adjustQty === 0}
                          >
                            {adjustMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setAdjustingId(null)}><X size={12} /></Button>
                        </div>
                      ) : (
                        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => startAdjust(item.id)}>Adjust</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {stockPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Showing {(stockPage - 1) * PAGE_SIZE + 1}–{Math.min(stockPage * PAGE_SIZE, totalSKUs)} of {totalSKUs}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="icon" disabled={stockPage === 1} onClick={() => setStockPage(p => p - 1)}><ChevronLeft size={16} /></Button>
                <Button variant="outline" size="icon" disabled={stockPage === stockPages} onClick={() => setStockPage(p => p + 1)}><ChevronRight size={16} /></Button>
              </div>
            </div>
          )}
        </TabsContent>

        {/* ══════════════════════════════════════════════════
            TAB 2 — CREATE GRN
        ══════════════════════════════════════════════════ */}
        <TabsContent value="grn" className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 space-y-6">
            <h2 className="font-semibold text-foreground text-base">New Goods Receipt Note</h2>

            {/* GRN Header Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Supplier <span className="text-destructive">*</span></label>
                <Select value={grnSupplier} onValueChange={setGrnSupplier}>
                  <SelectTrigger><SelectValue placeholder="Select supplier..." /></SelectTrigger>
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
                <label className="text-sm font-medium text-foreground">Receipt Date <span className="text-destructive">*</span></label>
                <Popover open={grnDateOpen} onOpenChange={setGrnDateOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !grnDate && "text-muted-foreground")}>
                      <CalendarIcon size={15} className="mr-2" />
                      {grnDate ? format(grnDate, "dd/MM/yyyy") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={grnDate} onSelect={d => { setGrnDate(d); setGrnDateOpen(false); }} className="p-3 pointer-events-auto" initialFocus />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Reference # <span className="text-muted-foreground font-normal">(optional)</span></label>
                <Input placeholder="e.g. PO-1234" value={grnReference} onChange={e => setGrnReference(e.target.value)} />
              </div>
            </div>

            {/* Items Table */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Items</p>
              <div className="rounded-md border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead>Product</TableHead>
                      <TableHead>Variant</TableHead>
                      <TableHead className="w-24 text-right">Qty</TableHead>
                      <TableHead className="w-36 text-right">Unit Cost (₫)</TableHead>
                      <TableHead className="w-36 text-right">Subtotal</TableHead>
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {grnItems.map(row => (
                      <TableRow key={row.id}>
                        <TableCell>
                          <Select value={row.productId} onValueChange={v => updateGrnRow(row.id, "productId", v)}>
                            <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select product..." /></SelectTrigger>
                            <SelectContent>
                              {inventoryLoading ? (
                                <div className="p-2"><Skeleton className="h-4 w-full" /></div>
                              ) : stockItems.map(p => (
                                <SelectItem key={p.id} value={p.productId}>{p.productName}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Input className="h-8 text-sm" placeholder="e.g. Size 7 / Gold" value={row.variantLabel} onChange={e => updateGrnRow(row.id, "variantLabel", e.target.value)} />
                        </TableCell>
                        <TableCell>
                          <Input type="number" min={1} className="h-8 text-sm text-right" value={row.qty} onChange={e => updateGrnRow(row.id, "qty", Math.max(1, Number(e.target.value)))} />
                        </TableCell>
                        <TableCell>
                          <Input type="number" min={0} className="h-8 text-sm text-right" value={row.unitCost} onChange={e => updateGrnRow(row.id, "unitCost", Math.max(0, Number(e.target.value)))} />
                        </TableCell>
                        <TableCell className="text-right text-sm font-medium">{vnd(row.qty * row.unitCost)}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => removeGrnRow(row.id)} disabled={grnItems.length === 1}>
                            <Trash2 size={14} />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Button variant="outline" size="sm" onClick={addGrnRow} className="gap-1.5">
                <Plus size={14} /> Add Item
              </Button>
            </div>

            {/* Notes + Total */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Notes <span className="text-muted-foreground font-normal">(optional)</span></label>
                <Textarea placeholder="Additional notes..." value={grnNotes} onChange={e => setGrnNotes(e.target.value)} rows={3} />
              </div>
              <div className="flex flex-col justify-end">
                <div className="rounded-lg border border-border bg-muted/30 p-4 text-right">
                  <p className="text-sm text-muted-foreground mb-1">Total Cost</p>
                  <p className="text-2xl font-bold text-foreground">{vnd(grnTotal)}</p>
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="flex justify-end">
              <Button
                onClick={handleSubmitGrn}
                disabled={submittingGrn || !grnSupplier || grnItems.every(r => !r.productId)}
                className="bg-[hsl(var(--gold))] hover:bg-[hsl(var(--gold)/0.85)] text-white border-0 gap-2"
              >
                {submittingGrn ? <Loader2 size={15} className="animate-spin" /> : null}
                {submittingGrn ? "Creating..." : "Create GRN"}
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* ══════════════════════════════════════════════════
            TAB 3 — GRN HISTORY
        ══════════════════════════════════════════════════ */}
        <TabsContent value="history" className="space-y-4">
          <div className="relative max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search GRN # or supplier..." className="pl-9" value={historySearch} onChange={e => setHistorySearch(e.target.value)} />
          </div>

          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>GRN #</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead className="text-right">Total Cost</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">View</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredHistory.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-10">No records found.</TableCell></TableRow>
                ) : filteredHistory.map(g => (
                  <TableRow key={g.id}>
                    <TableCell className="font-mono font-semibold text-sm">{g.grnNumber}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{g.date}</TableCell>
                    <TableCell className="font-medium">{g.supplierName}</TableCell>
                    <TableCell className="text-right">{g.items.length}</TableCell>
                    <TableCell className="text-right font-medium">{vnd(g.totalCost)}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{g.createdBy}</TableCell>
                    <TableCell><GrnStatusBadge status={g.status} /></TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={() => setViewingGrn(g)}>
                        <Eye size={13} /> View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* ── GRN Detail Dialog ── */}
      <Dialog open={!!viewingGrn} onOpenChange={() => setViewingGrn(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {viewingGrn?.grnNumber}
              {viewingGrn && <GrnStatusBadge status={viewingGrn.status} />}
            </DialogTitle>
          </DialogHeader>
          {viewingGrn && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-3 gap-4 text-muted-foreground">
                <div><span className="text-foreground font-medium">Supplier:</span><br />{viewingGrn.supplierName}</div>
                <div><span className="text-foreground font-medium">Date:</span><br />{viewingGrn.date}</div>
                <div><span className="text-foreground font-medium">Reference:</span><br />{viewingGrn.referenceNumber ?? "\u2014"}</div>
              </div>

              <div className="rounded-md border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead>Product</TableHead>
                      <TableHead>Variant</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Unit Cost</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewingGrn.items.map((item, idx) => {
                      const prod = stockItems.find(p => p.productId === item.productId);
                      return (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{prod?.productName ?? item.productId}</TableCell>
                          <TableCell className="text-muted-foreground">{item.variantLabel || "\u2014"}</TableCell>
                          <TableCell className="text-right">{item.qty}</TableCell>
                          <TableCell className="text-right">{vnd(item.unitCost)}</TableCell>
                          <TableCell className="text-right font-medium">{vnd(item.qty * item.unitCost)}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {viewingGrn.notes && (
                <div className="rounded-md bg-muted/30 px-4 py-3 text-muted-foreground">
                  <p className="text-foreground font-medium mb-1">Notes</p>
                  {viewingGrn.notes}
                </div>
              )}

              <div className="flex justify-end">
                <div className="rounded-lg border border-border bg-muted/30 px-6 py-3 text-right">
                  <p className="text-xs text-muted-foreground mb-0.5">Total Cost</p>
                  <p className="text-xl font-bold text-foreground">{vnd(viewingGrn.totalCost)}</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingGrn(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
