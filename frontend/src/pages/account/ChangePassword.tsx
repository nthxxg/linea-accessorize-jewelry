import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import ShieldCheck from "lucide-react/dist/esm/icons/shield-check";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { toast } from "sonner";
import { useChangePassword } from "@/hooks/useAccountQueries";
import { useAuthStore } from "@/stores/authStore";
import { getErrorMessage } from "@/services/apiClient";

/* ─── Password strength helper ───────────────────────────── */
interface StrengthResult {
  level: 0 | 1 | 2 | 3;
  label: string;
  color: string;
  width: string;
}

function getStrength(password: string): StrengthResult {
  if (!password || password.length < 8) {
    return { level: 0, label: "", color: "", width: "0%" };
  }

  let types = 0;
  if (/[a-z]/.test(password)) types++;
  if (/[A-Z]/.test(password)) types++;
  if (/[0-9]/.test(password)) types++;
  if (/[^a-zA-Z0-9]/.test(password)) types++;

  if (types >= 3) {
    return { level: 3, label: "Mạnh", color: "#22c55e", width: "100%" };
  } else if (types === 2) {
    return { level: 2, label: "Trung bình", color: "#eab308", width: "66%" };
  } else {
    return { level: 1, label: "Yếu", color: "#ef4444", width: "33%" };
  }
}

/* ─── Zod schema ─────────────────────────────────────────── */
const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại"),
    newPassword: z.string().min(8, "Mật khẩu mới phải có ít nhất 8 ký tự"),
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới"),
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: "Mật khẩu mới phải khác mật khẩu hiện tại",
    path: ["newPassword"],
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Mật khẩu không khớp",
    path: ["confirmPassword"],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

/* ─── Page ───────────────────────────────────────────────── */
export default function ChangePassword() {
  const { t } = useTranslation('account');
  const [serverError, setServerError] = useState<string | null>(null);
  const changePassword = useChangePassword();
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const newPasswordValue = form.watch("newPassword");
  const strength = getStrength(newPasswordValue);

  const onSubmit = (values: ChangePasswordValues) => {
    setServerError(null);
    changePassword.mutate(
      { currentPassword: values.currentPassword, newPassword: values.newPassword },
      {
        onSuccess: async () => {
          toast.success(t("toast.passwordChanged"), {
            description: t("toast.passwordChangedDesc"),
          });
          form.reset();
          await logout();
          navigate("/dang-nhap", { replace: true });
        },
        onError: (error) => {
          const msg = getErrorMessage(error);
          setServerError(msg);
          toast.error(msg);
        },
      }
    );
  };

  return (
    <div className="px-10 py-10">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="font-serif text-2xl text-foreground mb-1">Đổi mật khẩu</h1>
        <p className="text-sm text-muted-foreground">
          Bảo vệ tài khoản của bạn bằng mật khẩu mạnh.
        </p>
      </div>

      <Card className="max-w-[420px] rounded-2xl shadow-sm">
        <CardContent className="px-8 pt-8 pb-8">
          {/* Shield icon */}
          <div className="flex justify-center mb-6">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{ background: "hsl(var(--primary) / 0.1)" }}
            >
              <ShieldCheck size={26} style={{ color: "hsl(var(--primary))" }} />
            </div>
          </div>

          {/* Server error */}
          {serverError && (
            <Alert variant="destructive" className="mb-5 rounded-xl">
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              {/* Current Password */}
              <FormField
                control={form.control}
                name="currentPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mật khẩu hiện tại</FormLabel>
                    <FormControl>
                      <PasswordInput
                        placeholder="Nhập mật khẩu hiện tại"
                        className="rounded-xl h-11"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* New Password + strength bar */}
              <FormField
                control={form.control}
                name="newPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mật khẩu mới</FormLabel>
                    <FormControl>
                      <PasswordInput
                        placeholder="Tối thiểu 8 ký tự"
                        className="rounded-xl h-11"
                        {...field}
                      />
                    </FormControl>

                    {/* Strength bar */}
                    {newPasswordValue.length > 0 && (
                      <div className="mt-2 space-y-1">
                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: strength.width,
                              background: strength.color,
                            }}
                          />
                        </div>
                        {strength.label && (
                          <p
                            className="text-xs font-medium"
                            style={{ color: strength.color }}
                          >
                            {strength.label}
                          </p>
                        )}
                      </div>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Confirm Password */}
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Xác nhận mật khẩu mới</FormLabel>
                    <FormControl>
                      <PasswordInput
                        placeholder="Nhập lại mật khẩu mới"
                        className="rounded-xl h-11"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Submit */}
              <Button
                type="submit"
                className="w-full rounded-xl h-11 text-white mt-2"
                style={{ background: "hsl(var(--primary))" }}
                disabled={changePassword.isPending}
              >
                {changePassword.isPending && <Loader2 size={16} className="mr-2 animate-spin" />}
                {changePassword.isPending ? "Đang lưu…" : "Lưu thay đổi"}
              </Button>

              {/* Cancel */}
              <div className="text-center">
                <button
                  type="button"
                  className="text-sm text-muted-foreground hover:underline transition-colors"
                  onClick={() => { form.reset(); setServerError(null); }}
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
