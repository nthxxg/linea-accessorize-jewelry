import { useState, useEffect } from "react";
import { MapPin, Plus, Pencil, Trash2, CheckCircle, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  useAddresses,
  useCreateAddress,
  useUpdateAddress,
  useDeleteAddress,
  useSetDefaultAddress,
} from "@/hooks/useAccountQueries";
import { getErrorMessage } from "@/services/apiClient";
import type { UserAddress } from "@/types/api.types";

const PROVINCES = [
  "Ho Chi Minh City",
  "Hanoi",
  "Da Nang",
  "Can Tho",
  "Hai Phong",
];

/* ─── Address form schema ────────────────────────────────── */
const addressSchema = z.object({
  recipientName: z.string().min(1, "Vui lòng nhập tên người nhận"),
  phone: z.string().min(1, "Vui lòng nhập số điện thoại"),
  addressDetail: z.string().min(1, "Vui lòng nhập địa chỉ"),
  ward: z.string().min(1, "Vui lòng nhập phường/xã"),
  district: z.string().min(1, "Vui lòng nhập quận/huyện"),
  province: z.string().min(1, "Vui lòng chọn tỉnh/thành phố"),
  isDefault: z.boolean(),
});

type AddressFormValues = z.infer<typeof addressSchema>;

/* ─── Address Form Dialog ────────────────────────────────── */
interface AddressDialogProps {
  open: boolean;
  editing: UserAddress | null;
  onClose: () => void;
  onSave: (data: AddressFormValues, id?: string) => void;
  saving: boolean;
}

function AddressDialog({ open, editing, onClose, onSave, saving }: AddressDialogProps) {
  const form = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      recipientName: "",
      phone: "",
      addressDetail: "",
      ward: "",
      district: "",
      province: "",
      isDefault: false,
    },
  });

  useEffect(() => {
    if (open) {
      form.reset(
        editing
          ? {
              recipientName: editing.recipientName,
              phone: editing.phone,
              addressDetail: editing.addressDetail,
              ward: editing.ward,
              district: editing.district,
              province: editing.province,
              isDefault: editing.isDefault,
            }
          : {
              recipientName: "",
              phone: "",
              addressDetail: "",
              ward: "",
              district: "",
              province: "",
              isDefault: false,
            }
      );
    }
  }, [open, editing, form]);

  const handleSubmit = (values: AddressFormValues) => {
    onSave(values, editing?.id);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[500px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg">
            {editing ? "Chỉnh sửa địa chỉ" : "Thêm địa chỉ mới"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 pt-1">
            {/* Row: Name + Phone */}
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="recipientName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Họ và tên</FormLabel>
                    <FormControl>
                      <Input placeholder="Sophia Laurent" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Số điện thoại</FormLabel>
                    <FormControl>
                      <Input placeholder="+84 900 000 000" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Street Address */}
            <FormField
              control={form.control}
              name="addressDetail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Địa chỉ</FormLabel>
                  <FormControl>
                    <Input placeholder="12 Nguyen Hue Blvd" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Row: Ward + District */}
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="ward"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phường/Xã</FormLabel>
                    <FormControl>
                      <Input placeholder="Ben Nghe Ward" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="district"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quận/Huyện</FormLabel>
                    <FormControl>
                      <Input placeholder="District 1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Province / City */}
            <FormField
              control={form.control}
              name="province"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tỉnh / Thành phố</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn tỉnh/thành phố" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {PROVINCES.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Is Default */}
            <FormField
              control={form.control}
              name="isDefault"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2.5 space-y-0 pt-1">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      className="data-[state=checked]:bg-[hsl(var(--primary))] data-[state=checked]:border-[hsl(var(--primary))]"
                    />
                  </FormControl>
                  <FormLabel className="font-normal text-sm cursor-pointer">
                    Đặt làm địa chỉ mặc định
                  </FormLabel>
                </FormItem>
              )}
            />

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="rounded-xl text-white"
                style={{ background: "hsl(var(--primary))" }}
              >
                {saving && <Loader2 size={14} className="mr-2 animate-spin" />}
                Lưu địa chỉ
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Address Card ───────────────────────────────────────── */
interface AddressCardProps {
  address: UserAddress;
  onSetDefault: (id: string) => void;
  onEdit: (address: UserAddress) => void;
  onDelete: (id: string) => void;
}

function AddressCard({
  address,
  onSetDefault,
  onEdit,
  onDelete,
}: AddressCardProps) {
  return (
    <Card className="rounded-2xl shadow-sm border border-border overflow-hidden">
      <CardContent className="p-0">
        <div className="px-5 pt-5 pb-4">
          <div className="flex items-start justify-between gap-2 mb-1">
            <span className="font-semibold text-sm text-foreground">
              {address.recipientName}
            </span>
            {address.isDefault && (
              <Badge
                className="text-[10px] shrink-0 px-2 py-0.5 rounded-full text-white border-0"
                style={{ background: "hsl(var(--primary))" }}
              >
                Mặc định
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mb-3">{address.phone}</p>

          <p className="text-sm text-foreground/80 leading-relaxed">
            {address.addressDetail}
            <br />
            {address.ward}, {address.district}
            <br />
            {address.province}
          </p>
        </div>

        <Separator />

        <div className="px-5 py-3 flex items-center justify-between gap-2">
          {!address.isDefault ? (
            <button
              onClick={() => onSetDefault(address.id)}
              className="text-xs font-medium transition-colors"
              style={{ color: "hsl(var(--primary))" }}
            >
              Đặt làm mặc định
            </button>
          ) : (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <CheckCircle size={12} style={{ color: "hsl(var(--primary))" }} />
              Mặc định
            </span>
          )}

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-3 text-xs rounded-lg"
              onClick={() => onEdit(address)}
            >
              <Pencil size={12} className="mr-1" />
              Sửa
            </Button>

            {/* AlertDialog confirmation for destructive delete action */}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-3 text-xs rounded-lg text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 size={12} className="mr-1" />
                  Xóa
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Xóa địa chỉ này?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Bạn có chắc muốn xóa địa chỉ này? Hành động này không thể hoàn tác.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Hủy</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(address.id)}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Có, xóa
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── Empty state ────────────────────────────────────────── */
function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div
        className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
        style={{ background: "hsl(var(--primary) / 0.12)" }}
      >
        <MapPin size={28} style={{ color: "hsl(var(--primary))" }} />
      </div>
      <h3 className="font-serif text-lg text-foreground mb-1">Chưa có địa chỉ nào được lưu</h3>
      <p className="text-sm text-muted-foreground mb-6">
        Thêm địa chỉ giao hàng để thanh toán nhanh hơn.
      </p>
      <Button
        className="rounded-xl px-6 text-white"
        style={{ background: "hsl(var(--primary))" }}
        onClick={onAdd}
      >
        <Plus size={16} className="mr-2" />
        Thêm địa chỉ đầu tiên
      </Button>
    </div>
  );
}

/* ─── Loading skeleton ───────────────────────────────────── */
function AddressSkeleton() {
  return (
    <Card className="rounded-2xl shadow-sm border border-border overflow-hidden">
      <CardContent className="p-0">
        <div className="px-5 pt-5 pb-4 space-y-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-48" />
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
        <Separator />
        <div className="px-5 py-3 flex items-center justify-between">
          <Skeleton className="h-3 w-20" />
          <div className="flex gap-2">
            <Skeleton className="h-7 w-16 rounded-lg" />
            <Skeleton className="h-7 w-16 rounded-lg" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── Main page ──────────────────────────────────────────── */
export default function ManageAddresses() {
  const { data: addresses = [], isLoading, error } = useAddresses();
  const createAddress = useCreateAddress();
  const updateAddress = useUpdateAddress();
  const deleteAddress = useDeleteAddress();
  const setDefaultAddress = useSetDefaultAddress();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<UserAddress | null>(null);

  useEffect(() => {
    if (error) toast.error("Không thể tải địa chỉ");
  }, [error]);

  const isSaving = createAddress.isPending || updateAddress.isPending;

  /* ── Delete handler — called after AlertDialog confirmation ── */
  const handleDelete = (id: string) => {
    deleteAddress.mutate(id, {
      onSuccess: () => toast.success("Đã xóa địa chỉ", { description: "Địa chỉ đã được xóa." }),
      onError: (err) => toast.error("Xóa thất bại", { description: getErrorMessage(err) }),
    });
  };

  /* ── Set default ── */
  const handleSetDefault = (id: string) => {
    setDefaultAddress.mutate(id, {
      onSuccess: () => toast.success("Đã cập nhật địa chỉ mặc định"),
      onError: (err) => toast.error(getErrorMessage(err)),
    });
  };

  /* ── Open dialog ── */
  const handleAddNew = () => {
    setEditingAddress(null);
    setDialogOpen(true);
  };

  const handleEdit = (address: UserAddress) => {
    setEditingAddress(address);
    setDialogOpen(true);
  };

  /* ── Save from dialog ── */
  const handleSave = (data: AddressFormValues, id?: string) => {
    const payload = {
      recipientName: data.recipientName,
      phone: data.phone,
      addressDetail: data.addressDetail,
      ward: data.ward,
      district: data.district,
      province: data.province,
      isDefault: data.isDefault,
    };

    if (id) {
      updateAddress.mutate(
        { id, payload },
        {
          onSuccess: () => {
            toast.success("Đã cập nhật địa chỉ", { description: "Địa chỉ của bạn đã được lưu." });
            setDialogOpen(false);
          },
          onError: (err) => toast.error(getErrorMessage(err)),
        }
      );
    } else {
      createAddress.mutate(payload, {
        onSuccess: () => {
          toast.success("Đã thêm địa chỉ", { description: "Địa chỉ mới đã được lưu." });
          setDialogOpen(false);
        },
        onError: (err) => toast.error(getErrorMessage(err)),
      });
    }
  };

  return (
    <div className="px-10 py-10">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-2xl text-foreground mb-1">Địa chỉ của tôi</h1>
          <p className="text-sm text-muted-foreground">
            Quản lý các địa chỉ giao hàng đã lưu.
          </p>
        </div>
        {!isLoading && addresses.length > 0 && (
          <Button
            className="shrink-0 rounded-xl text-white"
            style={{ background: "hsl(var(--primary))" }}
            onClick={handleAddNew}
          >
            <Plus size={16} className="mr-2" />
            Thêm địa chỉ mới
          </Button>
        )}
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => <AddressSkeleton key={i} />)}
        </div>
      )}

      {/* Empty state or grid */}
      {!isLoading && addresses.length === 0 ? (
        <EmptyState onAdd={handleAddNew} />
      ) : !isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              onSetDefault={handleSetDefault}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      ) : null}

      {/* Add / Edit dialog */}
      <AddressDialog
        open={dialogOpen}
        editing={editingAddress}
        onClose={() => setDialogOpen(false)}
        onSave={handleSave}
        saving={isSaving}
      />
    </div>
  );
}
