import { useState } from "react";
import { useTranslation } from 'react-i18next';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "../ui/label";
import {z} from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PasswordInput } from "@/components/ui/password-input";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "sonner";
import { getErrorMessage } from "@/services/apiClient";



const signUpSchema = z.object({
  firstname: z.string().min(1, { message: "Vui lòng nhập tên" }),
  lastname: z.string().min(1, { message: "Vui lòng nhập họ" }),
  username: z.string().min(3, { message: "Tên đăng nhập phải có ít nhất 3 ký tự" }),
  email: z.string().email({ message: "Địa chỉ email không hợp lệ" }),
  password: z.string().min(6, { message: "Mật khẩu phải có ít nhất 6 ký tự" }),
});

type SignUpFormValues = z.infer<typeof signUpSchema>;

export function SignUpForm({
  className,
  ...props
}: React.ComponentProps<"div">) {

  const { t } = useTranslation('auth');
  const registerUser = useAuthStore((s) => s.register);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
  });
  const onSubmit = async (data: SignUpFormValues) => {
    try {
      setServerError(null);
      await registerUser({
        email: data.email,
        username: data.username,
        password: data.password,
        firstName: data.firstname,
        lastName: data.lastname,
      });
      toast.success(t('signup.success'));
      const redirect = searchParams.get('redirect');
      // Truyền email qua router state để trang xác minh có thể dùng cho resend
      navigate(
        redirect ? `/xac-thuc-email?redirect=${encodeURIComponent(redirect)}` : '/xac-thuc-email',
        { state: { email: data.email } },
      );
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0 border-border">
        <CardContent className="grid p-0 md:grid-cols-2">
          <form className="p-6 md:p-8" onSubmit={handleSubmit(onSubmit)} >
            <div className="flex flex-col gap-6">
              {/* Header - Logo */}
              <div className="flex flex-col items-center gap-2 text-center">
                <Link to="/"
                  className="mx-auto block w-fit text-center"
                >
                  <img src="/LINEA_JEWELRY_INC.svg" alt="logo" />
                </Link>
                <hr />
                <h1 className="text-2xl ">{t('signup.heading')}</h1>
                <p className="text-muted-foreground text-balance">
                  {t('signup.subheading')}
                </p>
              </div>
              {/* Name fields */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label
                    htmlFor="lastname"
                    className="block text-sm"
                    >{t('signup.firstNameLabel')}</Label>
                  <Input
                    type="text"
                    id="lastname"
                    placeholder={t('signup.firstNamePlaceholder')}
                    {...register("lastname")} />
                    {errors.lastname && (
                      <p className="text-destructive text-sm">{errors.lastname.message}</p>
                    )}
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="firstname"
                    className="block text-sm"
                    >{t('signup.lastNameLabel')}</Label>
                  <Input
                    type="text"
                    id="firstname"
                    placeholder={t('signup.lastNamePlaceholder')}
                    {...register("firstname")} />
                    {errors.firstname && (
                      <p className="text-destructive text-sm">{errors.firstname.message}</p>
                    )}
                </div>
              </div>
              {/* user name */}
              <div className="flex flex-col gap-3">
                  <Label
                      htmlFor="username"
                      className="block text-sm"
                    >
                      {t('signup.usernameLabel')}

                  </Label>
                  <Input
                    type="text"
                    id="username"
                    placeholder={t('signup.usernamePlaceholder')}
                    {...register("username")} />
                    {errors.username && (
                      <p className="text-destructive text-sm">{errors.username.message}</p>
                    )}
                </div>
              {/* email */}
              <div className="flex flex-col gap-3">

                  <Label
                      htmlFor="email"
                      className="block text-sm"
                    >
                      {t('signup.emailLabel')}
                  </Label>
                  <Input
                    type="email"
                    id="email"
                    placeholder={t('signup.emailPlaceholder')}
                    {...register("email")} />
                    {errors.email && (
                      <p className="text-destructive text-sm">{errors.email.message}</p>
                    )}
                </div>
              {/* password */}
              <div className="flex flex-col gap-3">
                  <Label
                      htmlFor="password"
                      className="block text-sm"
                    >
                      {t('signup.passwordLabel')}
                  </Label>
                  <PasswordInput
                    id="password"
                    placeholder={t('signup.passwordPlaceholder')}
                    {...register("password")} />
                    {errors.password && (
                      <p className="text-destructive text-sm">{errors.password.message}</p>
                    )}
                </div>
                
              {serverError && (
                <p className="text-destructive text-sm text-center">{serverError}</p>
              )}

              {/* sign up button */}
              <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? t('signup.submitting') : t('signup.submit')}

              </Button>
              <div className="text-center text-sm">
                {t('signup.hasAccount')}{" "}
                <Link to={searchParams.get('redirect') ? `/dang-nhap?redirect=${encodeURIComponent(searchParams.get('redirect')!)}` : "/dang-nhap"} className="underline underline-offset-4">
                  {t('signup.loginLink')}
                </Link>
              </div>
            </div>
          </form>
          <div className="bg-muted relative hidden md:block">
            <img
              src="/placeholderSignUp.jpg"
              alt="Image"
              className="absolute inset-0 h-full w-full object-cover"
            //   className="absolute top-1/2 -translate-y-1/2 object-cover"
            />
          </div>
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
