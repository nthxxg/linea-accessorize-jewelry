import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export const sizeFormSchema = z.object({
  productId: z.string().optional(),
  value: z.string().trim().min(1, "Giá trị kích cỡ là bắt buộc").max(50),
  unit: z.string().trim().max(20).optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
});
export type SizeFormData = z.infer<typeof sizeFormSchema>;

interface SizeType {
  id: string;
  productId: string;
  value: string;
  unit: string;
  displayOrder: number;
}

export function SizeDialog({
  open,
  size,
  defaultProductId,
  onClose,
  onSave,
  saving,
}: {
  open: boolean;
  size: SizeType | null;
  defaultProductId?: string;
  onClose: () => void;
  onSave: (data: SizeFormData & { id?: string }) => void;
  saving: boolean;
}) {
  const isEdit = !!size;

  const form = useForm<SizeFormData>({
    resolver: zodResolver(sizeFormSchema),
    defaultValues: {
      productId: size?.productId ?? defaultProductId ?? "",
      value: size?.value ?? "",
      unit: size?.unit ?? "mm",
      displayOrder: size?.displayOrder ?? 0,
    },
  });

  const onValid = (data: SizeFormData) => {
    onSave({ ...data, ...(size?.id ? { id: size.id } : {}) });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[460px] !rounded-none max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg font-light">
            {isEdit ? "Chỉnh sửa kích cỡ" : "Thêm kích cỡ"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onValid)} className="space-y-4 py-1">
          <div className="flex gap-4">
            <div className="space-y-1.5 flex-1">
              <Label className="text-sm font-light">
                Giá trị <span className="text-destructive">*</span>
              </Label>
              <Input
                {...form.register("value")}
                placeholder="VD: 49"
                className={cn("rounded-none", form.formState.errors.value && "border-destructive")}
              />
              {form.formState.errors.value && (
                <p className="text-xs text-destructive">{form.formState.errors.value.message}</p>
              )}
            </div>

            <div className="space-y-1.5 w-24">
              <Label className="text-sm font-light">Đơn vị</Label>
              <Select value={form.watch("unit")} onValueChange={(v) => form.setValue("unit", v)}>
                <SelectTrigger className="rounded-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mm">mm</SelectItem>
                  <SelectItem value="cm">cm</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 w-24">
              <Label className="text-sm font-light">Thứ tự</Label>
              <Input
                {...form.register("displayOrder")}
                type="number"
                min="0"
                className="rounded-none"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} className="rounded-none font-light">
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="rounded-none px-6 font-light min-w-[100px]"
              style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
            >
              {saving ? (
                <>
                  <Loader2 size={14} className="animate-spin mr-2" />
                  Đang lưu...
                </>
              ) : (
                "Lưu"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
