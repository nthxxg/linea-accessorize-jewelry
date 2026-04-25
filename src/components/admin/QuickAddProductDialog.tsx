import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import { useCategories } from "@/hooks/useProductQueries";
import { useCreateProduct } from "@/hooks/useAdminQueries";
import { slugify } from "@/lib/slugify";
import { toast } from "sonner";
import { getErrorMessage } from "@/services/apiClient";

interface CreatedProduct {
  id: string;
  name: string;
  costPrice?: number;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreated: (product: CreatedProduct) => void;
}

export function QuickAddProductDialog({ open, onOpenChange, onCreated }: Props) {
  const { t } = useTranslation("admin");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [sku, setSku] = useState("");

  const { data: categories = [] } = useCategories();
  const createMutation = useCreateProduct();

  // 6 categories đầu hiển thị dạng chips, còn lại trong dropdown "Khác"
  const topCategories = categories.slice(0, 6);
  const moreCategories = categories.slice(6);

  const reset = () => {
    setName(""); setCategoryId(""); setPrice("");
    setCostPrice(""); setSku("");
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    createMutation.mutate(
      {
        payload: {
          name: trimmedName,
          slug: slugify(trimmedName),
          categoryId,
          price: parseFloat(price) || 0,
          costPrice: costPrice ? parseFloat(costPrice) : undefined,
          sku: sku.trim() || undefined,
          status: 'DRAFT',
        },
      },
      {
        onSuccess: (newProduct) => {
          onCreated({
            id: newProduct.id,
            name: newProduct.name,
            costPrice: costPrice ? parseFloat(costPrice) : undefined,
          });
          toast.success(t("products.toast.quickAddSuccess", { name: newProduct.name }));
          reset();
          onOpenChange(false);
        },
        onError: (err) => {
          toast.error(getErrorMessage(err));
        },
      }
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Thêm sản phẩm mới nhanh</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">
              Tên sản phẩm <span className="text-destructive">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Nhẫn bạc 925 đính đá CZ"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              Danh mục <span className="text-destructive">*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {topCategories.map((c) => (
                <Button
                  key={c.id}
                  type="button"
                  variant={categoryId === c.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCategoryId(c.id)}
                  className="h-9"
                >
                  {c.name}
                </Button>
              ))}
              {moreCategories.length > 0 && (
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="w-32 h-9 text-sm">
                    <SelectValue placeholder="Khác..." />
                  </SelectTrigger>
                  <SelectContent>
                    {moreCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                Giá bán (₫) <span className="text-destructive">*</span>
              </label>
              <Input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Giá nhập (₫)</label>
              <Input
                type="number"
                min={0}
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">SKU</label>
            <Input
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="Tuỳ chọn"
            />
          </div>

          <div className="rounded-md bg-muted/40 p-3 text-xs text-muted-foreground">
            Sản phẩm tạo ở trạng thái <strong>Nháp</strong> (chưa hiển thị trên trang bán).
            Vào trang Sản phẩm để bổ sung ảnh, mô tả, biến thể rồi đổi sang "Đang hoạt động".
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Huỷ</Button>
          <Button
            disabled={
              createMutation.isPending ||
              !name.trim() ||
              !categoryId ||
              !price ||
              parseFloat(price) <= 0
            }
            onClick={handleSubmit}
          >
            {createMutation.isPending && (
              <Loader2 size={15} className="animate-spin mr-1" />
            )}
            Tạo & chọn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
