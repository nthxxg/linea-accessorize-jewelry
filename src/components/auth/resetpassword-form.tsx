import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";



const resetPasswordSchema = z.object({
  email: z.string().email({ message: "Địa chỉ email không hợp lệ" }),
});

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
  });
  const onSubmit = async (data: ResetPasswordFormValues) => {
    // Gọi backend API để đặt lại mật khẩu
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0 border-border">
        <CardContent className="p-6 md:p-8">
          <form className="flex flex-col gap-6" onSubmit={handleSubmit(onSubmit)}>
            {/* Header - Logo */}
            <div className="flex flex-col items-center gap-2 text-center">
              
              <hr />
              <h1 className="text-2xl font-bold">Đặt lại mật khẩu</h1>
              
            </div>

            {/* Email */}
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

            {/* Nút tiếp theo */}
            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting}
            >
              Tiếp theo
            </Button>

            <div className="text-center text-sm">
              <Link to="/signin" className="underline underline-offset-4">Quay lại đăng nhập</Link>
              
            </div>
          </form>
        </CardContent>
      </Card>
      
    </div>
  );
}
