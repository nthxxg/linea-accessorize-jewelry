import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { authService } from "@/services/authService";
import { getErrorMessage } from "@/services/apiClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Check from "lucide-react/dist/esm/icons/check";
import CircleX from "lucide-react/dist/esm/icons/circle-x";
import LoaderCircle from "lucide-react/dist/esm/icons/loader-circle";

type Status = "loading" | "success" | "error";

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<Status>("loading");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setErrorMsg("Không có mã xác minh.");
      return;
    }

    authService
      .verifyEmail(token)
      .then(() => setStatus("success"))
      .catch((err) => {
        setStatus("error");
        setErrorMsg(getErrorMessage(err));
      });
  }, [token]);

  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10 absolute inset-0 z-0 ">
      <div className="w-full max-w-lg">
        <Card className="overflow-hidden p-0 border-border">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col gap-6 items-center text-center">

              {status === "loading" && (
                <>
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                    <LoaderCircle className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold">Đang xác minh email...</h1>
                    <p className="text-muted-foreground text-balance">
                      Vui lòng chờ trong khi chúng tôi xác nhận địa chỉ email của bạn.
                    </p>
                  </div>
                </>
              )}

              {status === "success" && (
                <>
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
                    <Check className="h-8 w-8 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold">Xác minh email thành công!</h1>
                    <p className="text-muted-foreground text-balance">
                      Email của bạn đã được xác minh thành công. Bạn có thể sử dụng đầy đủ các tính năng của tài khoản.
                    </p>
                  </div>
                  <div className="flex flex-col gap-3 w-full">
                    <Button asChild className="w-full">
                      <Link to="/">Về trang chủ</Link>
                    </Button>
                    <Link
                      to="/signin"
                      className="text-sm underline underline-offset-4"
                    >
                      Đi đến đăng nhập
                    </Link>
                  </div>
                </>
              )}

              {status === "error" && (
                <>
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                    <CircleX className="h-8 w-8 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold">Xác minh thất bại</h1>
                    <p className="text-muted-foreground text-balance">
                      {errorMsg || "Liên kết xác minh không hợp lệ hoặc đã hết hạn."}
                    </p>
                  </div>
                  <div className="flex flex-col gap-3 w-full">
                    <Button asChild className="w-full">
                      <Link to="/signin">Đi đến đăng nhập</Link>
                    </Button>
                    <p className="text-sm text-muted-foreground">
                      Cần liên kết mới?{" "}
                      <Link
                        to="/signin"
                        className="underline underline-offset-4"
                      >
                        Đăng nhập và gửi lại xác minh
                      </Link>
                    </p>
                  </div>
                </>
              )}

            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default VerifyEmail;
