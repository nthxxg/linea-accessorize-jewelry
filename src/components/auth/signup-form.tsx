import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "../ui/label";
import {z} from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PasswordInput } from "@/components/ui/password-input";
import { Link, useNavigate } from "react-router-dom";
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

  const registerUser = useAuthStore((s) => s.register);
  const navigate = useNavigate();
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
      toast.success("Tạo tài khoản thành công");
      navigate('/signin');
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
                <h1 className="text-2xl ">Bắt đầu</h1>
                <p className="text-muted-foreground text-balance">
                  Điền thông tin bên dưới để bắt đầu
                </p>
              </div>
              {/* Name fields */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label 
                    htmlFor="lastname"
                    className="block text-sm"
                    >Họ</Label>
                  <Input
                    type="text"
                    id="lastname"
                    placeholder="Họ của bạn"
                    {...register("lastname")} />
                    {errors.lastname && (
                      <p className="text-destructive text-sm">{errors.lastname.message}</p>
                    )}
                </div>
                <div className="space-y-2">
                  <Label 
                    htmlFor="firstname"
                    className="block text-sm"
                    >Tên</Label>
                  <Input
                    type="text"
                    id="firstname"
                    placeholder="Tên của bạn" 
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
              {/* email */}
              <div className="flex flex-col gap-3">
                 
                  <Label 
                      htmlFor="email" 
                      className="block text-sm" 
                    >
                      Email
                  </Label>
                  <Input 
                    type="email"
                    id="email" 
                    placeholder="example@gmail.com" 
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

              {/* sign up button */}
              <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}

              </Button>
              <div className="text-center text-sm">
                Đã có tài khoản?{" "}
                <Link to="/signin" className="underline underline-offset-4">
                  Đăng nhập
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
