import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { authService } from "@/services/authService";
import { toast } from "sonner";
import { getErrorMessage } from "@/services/apiClient";



const resetPasswordSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
});

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [isSuccess, setIsSuccess] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
  });
  const onSubmit = async (data: ResetPasswordFormValues) => {
    try {
      await authService.forgotPassword(data.email);
      setIsSuccess(true);
    } catch (error) {
      toast.error("An error occurred", { description: getErrorMessage(error) });
    }
  };

  if (isSuccess) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <Card className="overflow-hidden p-0 border-border">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col gap-6 items-center text-center">
              <h1 className="text-2xl font-bold">Check your email</h1>
              <p className="text-muted-foreground text-balance">
                If the email exists in the system, you will receive a password reset link.
              </p>
              <Link to="/signin" className="underline underline-offset-4 text-sm">
                Back to sign in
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
            {/* Header - Logo */}
            <div className="flex flex-col items-center gap-2 text-center">

              <hr />
              <h1 className="text-2xl font-bold">Reset password</h1>
              <p className="text-muted-foreground text-balance">
                Enter your registered email to receive a password reset link
              </p>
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

            {/* submit button */}
            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Sending..." : "Next"}
            </Button>

            <div className="text-center text-sm">
              <Link to="/signin" className="underline underline-offset-4">Back to sign in</Link>

            </div>
          </form>
        </CardContent>
      </Card>

    </div>
  );
}
