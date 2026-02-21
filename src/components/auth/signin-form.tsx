import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "../ui/label";
import {z} from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PasswordInput } from "@/components/ui/password-input";
import { Link } from "react-router-dom";



const signInSchema = z.object({
  username: z.string().min(3, { message: "Tên đăng nhập phải có ít nhất 3 ký tự" }),
  password: z.string().min(6, { message: "Mật khẩu phải có ít nhất 6 ký tự" }),
});

type SignInFormValues = z.infer<typeof signInSchema>;

export function SignInForm({
  className,
  ...props
}: React.ComponentProps<"div">) {

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
  });
  const onSubmit = async (data: SignInFormValues) => {
    // Gọi backend API để đăng nhập người dùng
  };
  
  const handleKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleSubmit(onSubmit)();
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
                <h1 className="text-2xl ">Chào mừng bạn quay lại!</h1>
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
                
              {/* nút đăng nhập */}
              <Button 
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  Đăng nhập
                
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
      <div className=" text-xs text-balance px-6 text-center *:[a]:hover:text-primary text-muted-foreground *:[a]:underline *:[a]:underline-offset-4">
        Bằng cách tiếp tục, bạn đồng ý với <a href="#">Điều khoản Dịch vụ</a> và{" "}
        <a href="#">Chính sách Bảo mật</a>.
      </div>
    </div>
  );
}