import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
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
    return { level: 3, label: "Strong", color: "#22c55e", width: "100%" };
  } else if (types === 2) {
    return { level: 2, label: "Medium", color: "#eab308", width: "66%" };
  } else {
    return { level: 1, label: "Weak", color: "#ef4444", width: "33%" };
  }
}

/* ─── Zod schema ─────────────────────────────────────────── */
const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(8, "New password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: "New password must differ from current password",
    path: ["newPassword"],
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

/* ─── Page ───────────────────────────────────────────────── */
export default function ChangePassword() {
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
          toast.success("Password changed successfully", {
            description: "Please sign in with your new password.",
          });
          form.reset();
          await logout();
          navigate("/signin", { replace: true });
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
        <h1 className="font-serif text-2xl text-foreground mb-1">Change Password</h1>
        <p className="text-sm text-muted-foreground">
          Keep your account secure with a strong password.
        </p>
      </div>

      <Card className="max-w-[420px] rounded-2xl shadow-sm">
        <CardContent className="px-8 pt-8 pb-8">
          {/* Shield icon */}
          <div className="flex justify-center mb-6">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{ background: "hsl(var(--gold) / 0.1)" }}
            >
              <ShieldCheck size={26} style={{ color: "hsl(var(--gold))" }} />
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
                    <FormLabel>Current Password</FormLabel>
                    <FormControl>
                      <PasswordInput
                        placeholder="Enter current password"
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
                    <FormLabel>New Password</FormLabel>
                    <FormControl>
                      <PasswordInput
                        placeholder="Min. 8 characters"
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
                    <FormLabel>Confirm New Password</FormLabel>
                    <FormControl>
                      <PasswordInput
                        placeholder="Re-enter new password"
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
                style={{ background: "hsl(var(--gold))" }}
                disabled={changePassword.isPending}
              >
                {changePassword.isPending && <Loader2 size={16} className="mr-2 animate-spin" />}
                {changePassword.isPending ? "Saving…" : "Save New Password"}
              </Button>

              {/* Cancel */}
              <div className="text-center">
                <button
                  type="button"
                  className="text-sm text-muted-foreground hover:underline transition-colors"
                  onClick={() => { form.reset(); setServerError(null); }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
