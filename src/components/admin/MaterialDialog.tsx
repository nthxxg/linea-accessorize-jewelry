import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import type { Material } from "@/types/api.types";

export const materialFormSchema = z.object({
  productId: z.string().optional(),
  value: z.string().trim().min(1, "Tên chất liệu (EN) là bắt buộc").max(100),
  label: z.string().trim().min(1, "Nhãn hiển thị (VI) là bắt buộc").max(100),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Mã màu không hợp lệ").or(z.literal("")).optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
});
export type MaterialFormData = z.infer<typeof materialFormSchema>;

export function MaterialDialog({
  open,
  material,
  defaultProductId,
  onClose,
  onSave,
  saving,
}: {
  open: boolean;
  material: Material | null;
  defaultProductId?: string;
  onClose: () => void;
  onSave: (data: MaterialFormData & { id?: string }) => void;
  saving: boolean;
}) {
  const isEdit = !!material;
  const colorInputRef = useRef<HTMLInputElement>(null);
  const form = useForm<MaterialFormData>({
    resolver: zodResolver(materialFormSchema),
    defaultValues: {
      productId: material?.productId ?? defaultProductId ?? "",
      value: material?.value ?? "",
      label: material?.label ?? "",
      colorHex: material?.colorHex ?? "",
      displayOrder: material?.displayOrder ?? 0,
    },
  });

  const onValid = (data: MaterialFormData) => {
    onSave({ ...data, ...(material?.id ? { id: material.id } : {}) });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[460px] !rounded-none max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg font-light">
            {isEdit ? "Chỉnh sửa chất liệu" : "Thêm chất liệu"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onValid)} className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label className="text-sm font-light">
              Tên (EN) <span className="text-destructive">*</span>
            </Label>
            <Input
              {...form.register("value")}
              placeholder="VD: Vàng 24K"
              className={cn("rounded-none", form.formState.errors.value && "border-destructive")}
            />
            {form.formState.errors.value && (
              <p className="text-xs text-destructive">{form.formState.errors.value.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm font-light">
              Nhãn (VI) <span className="text-destructive">*</span>
            </Label>
            <Input
              {...form.register("label")}
              placeholder="VD: Vàng"
              className={cn("rounded-none", form.formState.errors.label && "border-destructive")}
            />
            {form.formState.errors.label && (
              <p className="text-xs text-destructive">{form.formState.errors.label.message}</p>
            )}
          </div>

          <div className="flex gap-4">
            <div className="space-y-1.5 flex-1">
              <Label className="text-sm font-light">Mã màu</Label>
              <div className="flex gap-2 items-center">
                <Input
                  {...form.register("colorHex")}
                  placeholder="#D4AF37"
                  className={cn("rounded-none flex-1", form.formState.errors.colorHex && "border-destructive")}
                />
                <input
                  ref={colorInputRef}
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(form.watch("colorHex") ?? "") ? form.watch("colorHex")! : "#000000"}
                  onChange={(e) => form.setValue("colorHex", e.target.value, { shouldValidate: true })}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => colorInputRef.current?.click()}
                  className="w-8 h-8 border border-border shrink-0 cursor-pointer hover:ring-1 hover:ring-foreground/20 transition-shadow"
                  style={{
                    background: /^#[0-9a-fA-F]{6}$/.test(form.watch("colorHex") ?? "")
                      ? form.watch("colorHex")!
                      : "#ffffff",
                  }}
                  title="Chọn màu"
                />
              </div>
              {form.formState.errors.colorHex && (
                <p className="text-xs text-destructive">{form.formState.errors.colorHex.message}</p>
              )}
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
