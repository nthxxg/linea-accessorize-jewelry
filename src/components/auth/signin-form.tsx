import { useState, useMemo } from "react";
import { useTranslation } from 'react-i18next';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {z} from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PasswordInput } from "@/components/ui/password-input";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "sonner";
import { getErrorMessage } from "@/services/apiClient";
import axios from "axios";



type SignInFormValues = { username: string; password: string };

export function SignInForm({
  className,
  ...props
}: React.ComponentProps<"div">) {

  const { t } = useTranslation('auth');
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);

  const signInSchema = useMemo(() => z.object({
    username: z.string().min(3, { message: t("signin.validation.usernameMin") }),
    password: z.string().min(6, { message: t("signin.validation.passwordMin") }),
  }), [t]);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
  });
  const onSubmit = async (data: SignInFormValues) => {
    try {
      setServerError(null);
      await login({ username: data.username, password: data.password });
      toast.success(t('signin.success'));
      const redirectTo = searchParams.get('redirect') || '/';
      navigate(redirectTo);
    } catch (error) {
      if (axios.isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403)) {
        setServerError(t('signin.error'));
      } else {
        setServerError(getErrorMessage(error));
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
                
              {serverError && (
                <p className="text-destructive text-sm text-center">{serverError}</p>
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