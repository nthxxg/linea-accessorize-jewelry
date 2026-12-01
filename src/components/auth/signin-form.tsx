import { useState, useMemo } from "react";
import { useTranslation } from 'react-i18next';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PasswordInput } from "@/components/ui/password-input";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "sonner";
import { getErrorMessage, getErrorCode, getErrorMeta } from "@/services/apiClient";
import axios from "axios";

type SignInFormValues = { username: string; password: string };

// Discriminated union to render differently for each error type:
// - generic: display a standard error message (wrong password, server error, etc.)
// - unverified: display an amber block with two buttons (Resubmit / Open verification page)
type SignInError =
  | { kind: 'generic'; message: string }
  | { kind: 'unverified'; email: string; maskedEmail: string };

export function SignInForm({
  className,
  ...props
}: React.ComponentProps<"div">) {

  const { t } = useTranslation('auth');
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [signInError, setSignInError] = useState<SignInError | null>(null);

  const signInSchema = useMemo(() => z.object({
    username: z.string().min(3, { message: t("signin.validation.usernameMin") }),
    password: z.string().min(6, { message: t("signin.validation.passwordMin") }),
  }), [t]);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
  });

  const onSubmit = async (data: SignInFormValues) => {
    try {
      setSignInError(null);
      await login({ username: data.username, password: data.password });
      toast.success(t('signin.success'));
      const redirectTo = searchParams.get('redirect') || '/';
      navigate(redirectTo);
    } catch (error) {
      // Backend trả 403 + code EMAIL_NOT_VERIFIED + meta { email, maskedEmail }
      // → hiển thị block unverified với 2 CTA. Đây là edge case quan trọng để
      // user thoát khỏi vòng "đăng ký xong nhưng quên xác minh email".
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        const code = getErrorCode(error);
        const meta = getErrorMeta<{ email: string; maskedEmail: string }>(error);
        if (code === 'EMAIL_NOT_VERIFIED' && meta?.email && meta?.maskedEmail) {
          setSignInError({
            kind: 'unverified',
            email: meta.email,
            maskedEmail: meta.maskedEmail,
          });
          return;
        }
      }
      if (axios.isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403)) {
        setSignInError({ kind: 'generic', message: t('signin.error') });
      } else {
        setSignInError({ kind: 'generic', message: getErrorMessage(error) });
      }
    }
  };

return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0 border-border">
        <CardContent className="grid p-0 md:grid-cols-2">
          <div className="bg-muted relative hidden md:block">
            <img
              src="/placeholderSignIn.jpg"
              alt="Image"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
          <form className="p-6 md:p-8" onSubmit={handleSubmit(onSubmit)}>
            <div className="flex flex-col gap-6">
              {/* Header - Logo */}
              <div className="flex flex-col items-center gap-2 text-center">
                <Link to="/"
                  className="mx-auto block w-fit text-center"
                >
                 <img src="/LINEA_JEWELRY_INC.svg" alt="logo" />
                </Link>
                <hr />
                <hr />
                <h1 className="text-2xl ">{t('signin.heading')}</h1>
                <p className="text-muted-foreground text-balance">
                  {t('signin.subheading')}
                </p>
              </div>


              {/* username */}
              <div className="flex flex-col gap-3">
                  <Label
                      htmlFor="username"
                      className="block text-sm"
                    >
                      {t('signin.usernameLabel')}

                  </Label>
                  <Input
                    type="text"
                    id="username"
                    placeholder={t('signin.usernamePlaceholder')}
                    {...register("username")} />
                    {errors.username && (
                      <p className="text-destructive text-sm">{errors.username.message}</p>
                    )}
                </div>

              {/* password */}
              <div className="flex flex-col gap-3">
                  <Label
                      htmlFor="password"
                      className="block text-sm"
                    >
                      {t('signin.passwordLabel')}
                  </Label>
                  <PasswordInput
                    id="password"
                    placeholder={t('signin.passwordPlaceholder')}
                    {...register("password")} />
                    {errors.password && (
                      <p className="text-destructive text-sm">{errors.password.message}</p>
                    )}
                </div>

              {signInError?.kind === 'generic' && (
                <p className="text-destructive text-sm text-center">{signInError.message}</p>
              )}

              {signInError?.kind === 'unverified' && (
                <div className="rounded-md border border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-900/20 p-4 text-sm">
                  <p className="text-amber-900 dark:text-amber-100">
                    {t('signin.unverified.message', { email: signInError.maskedEmail })}
                  </p>
                </div>
              )}

              {/* sign in button */}
              <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? t('signin.submitting') : t('signin.submit')}

              </Button>
              <div className="text-center text-sm">
                <Link to="/dat-lai-mat-khau" className="underline underline-offset-4">
                  {t('signin.forgotPassword')}
                </Link>
              </div>
              <div className="text-center text-sm">
                <button
                  type="button"
                  onClick={() => {
                    const stateEmail =
                      signInError?.kind === 'unverified' ? signInError.email : undefined;
                    navigate(
                      '/xac-thuc-email',
                      stateEmail ? { state: { email: stateEmail } } : undefined,
                    );
                  }}
                  className="underline underline-offset-4 text-muted-foreground bg-transparent"
                >
                  {t('signin.verifyEmailHint')}
                </button>
              </div>
              <div className="text-center text-sm">
                {t('signin.noAccount')}{" "}
                <Link to="/dang-ky" className="underline underline-offset-4">
                  {t('signin.registerLink')}
                </Link>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
      <div className=" text-xs text-balance px-6 text-center *:[a]:hover:text-primary text-muted-foreground *:[a]:underline *:[a]:underline-offetset-4">
        {t('signin.termsPrefix')}{" "}<Link to="/dieu-khoan-dich-vu" className="underline underline-offset-4">
          {t('signin.termsLink')}
        </Link>{" "}{t('signin.termsAnd')}{" "}
        <Link to="/chinh-sach-bao-mat" className="underline underline-offset-4">
          {t('signin.privacyLink')}
        </Link>{" "}{t('signin.termsSuffix')}
      </div>
    </div>
  );
}
