import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from "@/components/ui/table";
import { useGrnProductPicker } from "@/hooks/useAdminQueries";
import type { InventoryItem } from "@/services/adminService";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onConfirm: (products: InventoryItem[]) => void;
}

export function BulkProductPickerDialog({ open, onOpenChange, onConfirm }: Props) {
  const [search, setSearch] = useState("");
  const [includeDraft, setIncludeDraft] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const { data, isLoading } = useGrnProductPicker({ search, includeDraft });
  const products = data?.data ?? [];

  const toggle = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleConfirm = () => {
    const selected = products.filter((p) => selectedIds.has(p.productId));
    onConfirm(selected);
    setSelectedIds(new Set());
    setSearch("");
    onOpenChange(false);
  };

  const handleCancel = () => {
    setSelectedIds(new Set());
    setSearch("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleCancel(); else onOpenChange(v); }}>
      <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Chọn nhiều sản phẩm</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 pb-3 border-b">
          <Input
            placeholder="Tìm theo tên hoặc SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
            <Checkbox checked={includeDraft} onCheckedChange={(v) => setIncludeDraft(!!v)} />
            Hiển thị cả sản phẩm Nháp (DRAFT)
          </label>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2 p-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-sm">
              Không tìm thấy sản phẩm nào
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 sticky top-0 z-10">
                  <TableHead className="w-10"></TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead className="text-right">Tồn</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => (
                  <TableRow
                    key={p.productId}
                    onClick={() => toggle(p.productId)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.has(p.productId)}
                        onCheckedChange={() => toggle(p.productId)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{p.productName}</TableCell>
                    <TableCell className="font-mono text-xs">{p.sku || "—"}</TableCell>
                    <TableCell className="text-right">{p.stockQuantity}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>Huỷ</Button>
          <Button disabled={selectedIds.size === 0} onClick={handleConfirm}>
            Thêm {selectedIds.size > 0 ? `${selectedIds.size} ` : ""}sản phẩm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
