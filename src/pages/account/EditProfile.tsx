import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Camera, Lock, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/authStore";
import { useUpdateProfile, useUploadAvatar } from "@/hooks/useAccountQueries";
import { getErrorMessage } from "@/services/apiClient";

const profileSchema = z.object({
  firstName: z.string().min(1, "Vui lòng nhập tên"),
  lastName: z.string().min(1, "Vui lòng nhập họ"),
  phone: z
    .string()
    .optional()
    .refine(
      (v) => !v || /^[\+\d\s\-\(\)]{7,15}$/.test(v),
      "Vui lòng nhập số điện thoại hợp lệ"
    ),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function EditProfile() {
  const { t } = useTranslation('account');
  const user = useAuthStore((s) => s.user);
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    user?.avatarUrl ?? null
  );
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user?.firstName ?? "",
      lastName: user?.lastName ?? "",
      phone: user?.phone ?? "",
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setAvatarPreview(url);

    const formData = new FormData();
    formData.append("file", file);
    uploadAvatar.mutate(formData, {
      onSuccess: (updatedUser) => {
        setAvatarPreview(updatedUser.avatarUrl ?? null);
        toast.success(t("toast.avatarUpdated"));
      },
      onError: (error) => {
        setAvatarPreview(user?.avatarUrl ?? null);
        toast.error(getErrorMessage(error));
      },
    });
  };

  const handleSubmit = (values: ProfileFormValues) => {
    updateProfile.mutate(
      { firstName: values.firstName, lastName: values.lastName, phone: values.phone },
      {
        onSuccess: () => {
          toast.success(t("toast.profileUpdated"), {
            description: t("toast.profileUpdatedDesc"),
          });
        },
        onError: (error) => {
          toast.error(getErrorMessage(error));
        },
      }
    );
  };

  const handleCancel = () => {
    form.reset({
      firstName: user?.firstName ?? "",
      lastName: user?.lastName ?? "",
      phone: user?.phone ?? "",
    });
    setAvatarPreview(user?.avatarUrl ?? null);
  };

  const initials = user
    ? ((user.firstName[0] ?? "") + (user.lastName[0] ?? "")).toUpperCase()
    : "";

  return (
    <div className="px-10 py-10 flex-1">
      <h1 className="font-serif text-2xl text-foreground tracking-tight">
        Chỉnh sửa hồ sơ
      </h1>
      <p className="text-sm text-muted-foreground mt-1">
        Quản lý thông tin cá nhân của bạn
      </p>

      <Card className="mt-8 max-w-[480px] rounded-2xl shadow-sm">
        <CardContent className="px-8 pt-8 pb-8">
          {/* Avatar upload */}
          <div className="flex flex-col items-center mb-8">
            <div className="relative">
              <Avatar
                className="h-20 w-20 ring-2 ring-offset-2"
                style={{ "--tw-ring-color": "hsl(var(--primary))" } as React.CSSProperties}
              >
                <AvatarImage src={avatarPreview ?? undefined} alt="Profile photo" />
                <AvatarFallback
                  className="text-lg font-serif font-medium"
                  style={{
                    background: "hsl(var(--primary) / 0.15)",
                    color: "hsl(var(--primary))",
                  }}
                >
                  {initials}
                </AvatarFallback>
                {uploadAvatar.isPending && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
                    <Loader2 size={24} className="animate-spin text-white" />
                  </div>
                )}
              </Avatar>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 h-7 w-7 rounded-full flex items-center justify-center shadow-md transition-opacity hover:opacity-90"
                style={{ background: "hsl(var(--primary))" }}
                aria-label="Thay đổi ảnh đại diện"
              >
                <Camera size={13} color="white" strokeWidth={2.5} />
              </button>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Nhấn để thay đổi ảnh
            </p>
          </div>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(handleSubmit)}
              className="space-y-5"
            >
              {/* First Name + Last Name */}
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Tên
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Sophia"
                          className="rounded-xl h-11"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground">
                        Họ
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Laurent"
                          className="rounded-xl h-11"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Email — read only */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Địa chỉ email
                </label>
                <div className="relative">
                  <Lock
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    value={user?.email ?? ""}
                    readOnly
                    disabled
                    className="pl-9 rounded-xl h-11 bg-muted/40 cursor-not-allowed text-muted-foreground"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Không thể thay đổi địa chỉ email
                </p>
              </div>

              {/* Phone */}
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground">
                      Số điện thoại{" "}
                      <span className="text-muted-foreground font-normal">
                        (không bắt buộc)
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="+84 900 000 000"
                        className="rounded-xl h-11"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Save button */}
              <Button
                type="submit"
                disabled={updateProfile.isPending}
                className="w-full h-11 rounded-xl font-medium text-sm mt-2"
                style={{
                  background: "hsl(var(--primary))",
                  color: "white",
                }}
              >
                {updateProfile.isPending && (
                  <Loader2 size={16} className="animate-spin mr-2" />
                )}
                {updateProfile.isPending ? "Đang lưu…" : "Lưu thay đổi"}
              </Button>

              {/* Cancel */}
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="text-sm text-muted-foreground hover:text-foreground hover:underline transition-colors"
                >
                  Hủy
                </button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
