import { useState } from "react";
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
  email: z.string().email({ message: "Invalid email address" }),
});

const newPasswordSchema = z.object({
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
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
            <div className="flex flex-col items-center gap-2 text-center">
              <hr />
              <h1 className="text-2xl font-bold">Reset password</h1>
              <p className="text-muted-foreground text-balance">
                Enter your registered email to receive a password reset link
              </p>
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
      toast.success("Password has been reset");
    } catch (error) {
      toast.error("Reset failed", { description: getErrorMessage(error) });
    }
  };

  if (isSuccess) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <Card className="overflow-hidden p-0 border-border">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col gap-6 items-center text-center">
              <h1 className="text-2xl font-bold">Password reset!</h1>
              <p className="text-muted-foreground text-balance">
                Your password has been successfully reset. You can now sign in with your new password.
              </p>
              <Link to="/signin" className="underline underline-offset-4 text-sm">
                Go to sign in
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
              <h1 className="text-2xl font-bold">Set new password</h1>
              <p className="text-muted-foreground text-balance">
                Enter your new password below
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Label htmlFor="newPassword" className="block text-sm">
                New Password
              </Label>
              <Input
                type="password"
                id="newPassword"
                placeholder="Enter new password"
                {...register("newPassword")}
              />
              {errors.newPassword && (
                <p className="text-destructive text-sm">{errors.newPassword.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <Label htmlFor="confirmPassword" className="block text-sm">
                Confirm Password
              </Label>
              <Input
                type="password"
                id="confirmPassword"
                placeholder="Confirm new password"
                {...register("confirmPassword")}
              />
              {errors.confirmPassword && (
                <p className="text-destructive text-sm">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Resetting..." : "Reset Password"}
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
