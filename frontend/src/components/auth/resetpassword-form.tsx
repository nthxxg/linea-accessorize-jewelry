import { useState } from "react";
import Check from "lucide-react/dist/esm/icons/check";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useSearchParams } from "react-router-dom";
import { authService } from "@/services/authService";
import { toast } from "sonner";
import { getErrorMessage } from "@/services/apiClient";

const emailSchema = z.object({
  email: z.string().email({ message: "Địa chỉ email không hợp lệ" }),
});

const newPasswordSchema = z.object({
  newPassword: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
  confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Mật khẩu không khớp",
  path: ["confirmPassword"],
});

type EmailFormValues = z.infer<typeof emailSchema>;
type NewPasswordFormValues = z.infer<typeof newPasswordSchema>;

export function ResetPasswordForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  if (token) {
    return <NewPasswordPhase token={token} className={className} {...props} />;
  }

  return <EmailPhase className={className} {...props} />;
}

function EmailPhase({ className, ...props }: React.ComponentProps<"div">) {
  const [isSuccess, setIsSuccess] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<EmailFormValues>({
    resolver: zodResolver(emailSchema),
  });

  const onSubmit = async (data: EmailFormValues) => {
    try {
      await authService.forgotPassword(data.email);
      setIsSuccess(true);
    } catch (error) {
      toast.error("Đã xảy ra lỗi", { description: getErrorMessage(error) });
    }
  };

  if (isSuccess) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <Card className="overflow-hidden p-0 border-border">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col gap-6 items-center text-center">
              <h1 className="text-2xl font-bold">Kiểm tra email của bạn</h1>
              <p className="text-muted-foreground text-balance">
                Nếu email tồn tại trong hệ thống, bạn sẽ nhận được liên kết đặt lại mật khẩu.
              </p>
              <Link to="/dang-nhap" className="underline underline-offset-4 text-sm">
                Quay lại đăng nhập
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0 border-border">
        <CardContent className="p-6 md:p-8">
          <form className="flex flex-col gap-6" onSubmit={handleSubmit(onSubmit)}>
            <div className="flex flex-col items-center gap-2 text-center">
              <hr />
              <h1 className="text-2xl ">Đặt lại mật khẩu</h1>
              
            </div>

            <div className="flex flex-col gap-3">
              <Label htmlFor="email" className="block text-sm">
                Email
              </Label>
              <Input
                type="email"
                id="email"
                placeholder="example@gmail.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-destructive text-sm">{errors.email.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Đang gửi..." : "Tiếp theo"}
            </Button>

            <div className="text-center text-sm">
              <Link to="/dang-nhap" className="underline underline-offset-4">Quay lại đăng nhập</Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function NewPasswordPhase({
  token,
  className,
  ...props
}: React.ComponentProps<"div"> & { token: string }) {
  const [isSuccess, setIsSuccess] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<NewPasswordFormValues>({
    resolver: zodResolver(newPasswordSchema),
  });

  const onSubmit = async (data: NewPasswordFormValues) => {
    try {
      await authService.resetPassword(token, data.newPassword);
      setIsSuccess(true);
      toast.success("Mật khẩu đã được đặt lại thành công");
    } catch (error) {
      toast.error("Đặt lại thất bại", { description: getErrorMessage(error) });
    }
  };

  if (isSuccess) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <Card className="overflow-hidden p-0 border-border">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col gap-6 items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                <Check className="h-6 w-6 text-green-600" />
              </div>
              <h1 className="text-2xl font-bold">Mật khẩu đã được đặt lại!</h1>
              <p className="text-muted-foreground text-balance">
                Mật khẩu của bạn đã được đặt lại thành công.
              </p>
              <Link to="/dang-nhap" className="underline underline-offset-4 text-sm">
                Đi đến đăng nhập
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0 border-border">
        <CardContent className="p-6 md:p-8">
          <form className="flex flex-col gap-6" onSubmit={handleSubmit(onSubmit)}>
            <div className="flex flex-col items-center gap-2 text-center">
              <hr />
              <h1 className="text-2xl ">Đặt lại mật khẩu</h1>
              <p className="text-muted-foreground text-balance">
                Nhập mật khẩu mới của bạn bên dưới
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Label htmlFor="newPassword" className="block text-sm">
                Mật Khẩu Mới
              </Label>
              <Input
                type="password"
                id="newPassword"
                placeholder="Nhập mật khẩu mới"
                {...register("newPassword")}
              />
              {errors.newPassword && (
                <p className="text-destructive text-sm">{errors.newPassword.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <Label htmlFor="confirmPassword" className="block text-sm">
                Xác Nhận Mật Khẩu
              </Label>
              <Input
                type="password"
                id="confirmPassword"
                placeholder="Xác nhận mật khẩu mới"
                {...register("confirmPassword")}
              />
              {errors.confirmPassword && (
                <p className="text-destructive text-sm">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Đang đặt lại..." : "Đặt lại mật khẩu"}
            </Button>

            <div className="text-center text-sm">
              <Link to="/dang-nhap" className="underline underline-offset-4">Quay lại đăng nhập</Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
