import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {z} from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PasswordInput } from "@/components/ui/password-input";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "sonner";
import { getErrorMessage } from "@/services/apiClient";
import axios from "axios";



const signInSchema = z.object({
  username: z.string().min(3, { message: "Tên đăng nhập phải có ít nhất 3 ký tự" }),
  password: z.string().min(6, { message: "Mật khẩu phải có ít nhất 6 ký tự" }),
});

type SignInFormValues = z.infer<typeof signInSchema>;

export function SignInForm({
  className,
  ...props
}: React.ComponentProps<"div">) {

  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
  });
  const onSubmit = async (data: SignInFormValues) => {
    try {
      setServerError(null);
      await login({ username: data.username, password: data.password });
      toast.success("Đăng nhập thành công");
      navigate('/');
    } catch (error) {
      if (axios.isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403)) {
        setServerError("Thông tin tài khoản không chính xác");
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
                <h1 className="text-2xl ">Chào mừng trở lại!</h1>
                <p className="text-muted-foreground text-balance">
                  Vui lòng đăng nhập để tiếp tục
                </p>
              </div>
            

              {/* username */}
              <div className="flex flex-col gap-3">
                  <Label 
                      htmlFor="username" 
                      className="block text-sm"
                    >
                      Tên đăng nhập

                  </Label>
                  <Input
                    type="text"
                    id="username"
                    placeholder="Tên đăng nhập"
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
                      Mật khẩu
                  </Label>
                  <PasswordInput
                    id="password"
                    placeholder="Mật khẩu" 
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
                  {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}

              </Button>
              <div className="text-center text-sm">
                <Link to="/reset-password" className="underline underline-offset-4">
                  Quên mật khẩu?
                </Link>
              </div>
              <div className="text-center text-sm">
                Chưa có tài khoản?{" "}
                <Link to="/signup" className="underline underline-offset-4">
                  Đăng ký
                </Link>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
      <div className=" text-xs text-balance px-6 text-center *:[a]:hover:text-primary text-muted-foreground *:[a]:underline *:[a]:underline-offetset-4">
        Bằng cách tiếp tục, bạn đồng ý với <Link to="/terms-of-service" className="underline underline-offset-4">
          Điều khoản dịch vụ
        </Link> và{" "}
        <Link to="/privacy-policy" className="underline underline-offset-4">
          Chính sách bảo mật
        </Link> của chúng tôi.
      </div>
    </div>
  );
}