import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from "@/components/ui/table";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { useAdminProducts } from "@/hooks/useAdminQueries";
import { useCategories } from "@/hooks/useProductQueries";
import { formatVND } from "@/lib/utils";
import {
  PRODUCT_STATUS_VALUES,
  getProductStatusLabel,
  getProductStatusBadgeClass,
} from "@/lib/productStatus";
import type { InventoryItem } from "@/services/adminService";
import type { ProductListItem, ProductStatus } from "@/types/api.types";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onConfirm: (products: InventoryItem[]) => void;
}

const PAGE_SIZE = 10;
// Radix Select forbids SelectItem value="". Use a non-empty sentinel for "no filter".
const ALL = "all";

function mapToInventoryItem(p: ProductListItem): InventoryItem {
  return {
    id: p.id,
    productId: p.id,
    productName: p.name,
    sku: p.sku ?? "",
    stockQuantity: p.stockQuantity,
    minStockLevel: 0,
    costPrice: p.costPrice ?? null,
    hasVariants: p.hasVariants,
    imageUrl: p.images.find((img) => img.isPrimary)?.url ?? p.images[0]?.url ?? null,
  };
}

export function GrnProductBrowserDialog({ open, onOpenChange, onConfirm }: Props) {
  const { t } = useTranslation("admin");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  // Track all products ever loaded to support cross-page selection
  const [seenProducts, setSeenProducts] = useState<Map<string, ProductListItem>>(new Map());

  const { data: productsData, isLoading } = useAdminProducts({
    page,
    limit: PAGE_SIZE,
    search: search || undefined,
    categoryId: categoryId === ALL ? undefined : categoryId,
    status: statusFilter === ALL ? undefined : statusFilter,
  });

  const { data: categories } = useCategories();

  const products = productsData?.data ?? [];
  const totalPages = productsData?.pagination?.totalPages ?? 1;
  const total = productsData?.pagination?.total ?? 0;

  // Accumulate all seen products to support cross-page selection
  const rawData = productsData?.data;
  useEffect(() => {
    if (!rawData?.length) return;
    setSeenProducts((prev) => {
      const next = new Map(prev);
      rawData.forEach((p) => next.set(p.id, p));
      return next;
    });
  }, [rawData]);

  const toggle = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleFilterChange = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setPage(1);
  };

  const handleConfirm = () => {
    const selected = Array.from(selectedIds)
      .map((id) => seenProducts.get(id))
      .filter((p): p is ProductListItem => !!p)
      .map(mapToInventoryItem);
    onConfirm(selected);
    reset();
  };

  const reset = () => {
    setSelectedIds(new Set());
    setSeenProducts(new Map());
    setSearch("");
    setCategoryId(ALL);
    setStatusFilter(ALL);
    setPage(1);
  };

  const handleCancel = () => {
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleCancel(); else onOpenChange(v); }}>
      <DialogContent className="w-[95vw] max-w-[1400px] max-h-[92vh] sm:max-w-[1400px] flex flex-col gap-0 p-0">
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogTitle>Duyệt danh sách sản phẩm</DialogTitle>
        </DialogHeader>

        {/* Filters */}
        <div className="px-6 pb-4 border-b space-y-3">
          <div className="flex flex-wrap gap-2">
            <Input
              className="flex-1 min-w-48"
              placeholder="Tìm theo tên hoặc SKU..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              autoFocus
            />
            <Select value={categoryId} onValueChange={handleFilterChange(setCategoryId)}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Tất cả danh mục" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Tất cả danh mục</SelectItem>
                {categories?.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={handleFilterChange(setStatusFilter)}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder={t("products.allStatuses")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t("products.allStatuses")}</SelectItem>
                {PRODUCT_STATUS_VALUES
                  .filter((s) => s !== "DELETED")
                  .map((s) => (
                    <SelectItem key={s} value={s}>
                      {getProductStatusLabel(s, t)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            {selectedIds.size > 0 && (
              <span className="self-center text-sm text-muted-foreground">
                Đã chọn: <strong>{selectedIds.size}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground text-sm">
              Không tìm thấy sản phẩm nào
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 sticky top-0 z-10">
                  <TableHead className="w-10"></TableHead>
                  <TableHead className="w-12"></TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead className="text-right">Giá</TableHead>
                  <TableHead className="text-right">Tồn</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => (
                  <TableRow
                    key={p.id}
                    onClick={() => toggle(p.id)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.has(p.id)}
                        onCheckedChange={() => toggle(p.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </TableCell>
                    <TableCell>
                      {p.images[0]?.url ? (
                        <img
                          src={p.images[0].url}
                          alt={p.name}
                          className="w-10 h-10 object-cover rounded border"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded border bg-muted flex items-center justify-center text-muted-foreground text-xs">
                          N/A
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-sm">{p.name}</p>
                      {p.sku && (
                        <p className="text-xs text-muted-foreground font-mono">{p.sku}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">{p.category.name}</Badge>
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {formatVND(p.price)}
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {p.stockQuantity}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={`${getProductStatusBadgeClass(p.status as ProductStatus)} hover:opacity-90 text-xs whitespace-nowrap`}
                      >
                        {getProductStatusLabel(p.status as ProductStatus, t)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-3 border-t flex items-center justify-between text-sm text-muted-foreground">
            <span>Hiển thị {products.length} trong {total} kết quả</span>
            <AdminPagination
              page={page}
              totalPages={totalPages}
              totalCount={total}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        )}

        <DialogFooter className="px-6 py-4 border-t">
          <Button variant="outline" onClick={handleCancel}>Huỷ</Button>
          <Button disabled={selectedIds.size === 0} onClick={handleConfirm}>
            Thêm {selectedIds.size > 0 ? `${selectedIds.size} ` : ""}sản phẩm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
