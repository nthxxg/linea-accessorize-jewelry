import { useEffect, useRef, useState } from "react";
import { useSearchParams, useLocation, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { authService } from "@/services/authService";
import { getErrorMessage } from "@/services/apiClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Check from "lucide-react/dist/esm/icons/check";
import CircleX from "lucide-react/dist/esm/icons/circle-x";
import LoaderCircle from "lucide-react/dist/esm/icons/loader-circle";
import Mail from "lucide-react/dist/esm/icons/mail";

type VerifyStatus = "pending" | "loading" | "success" | "error";
type ResendStatus = "idle" | "sending" | "sent" | "error";

const VerifyEmail = () => {
  const { t } = useTranslation('auth');
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const token = searchParams.get("token");
  const redirect = searchParams.get("redirect");
  const loginPath = redirect ? `/dang-nhap?redirect=${encodeURIComponent(redirect)}` : "/dang-nhap";

  // Email được truyền từ trang đăng ký qua router state — dùng cho resend khi chưa auth
  const emailFromState = (location.state as { email?: string } | null)?.email ?? '';

  const [status, setStatus] = useState<VerifyStatus>(token ? "loading" : "pending");
  const [errorMsg, setErrorMsg] = useState("");
  const [resendStatus, setResendStatus] = useState<ResendStatus>("idle");

  // Guard chống React 18 StrictMode double-fire useEffect trong môi trường development.
  // StrictMode mount → unmount → remount component, khiến effect chạy 2 lần.
  // Nếu không có guard, 2 API calls đồng thời cùng token có thể gây lỗi transaction.
  const hasCalledRef = useRef(false);

  useEffect(() => {
    if (!token) {
      setStatus("pending");
      return;
    }

    if (hasCalledRef.current) return;
    hasCalledRef.current = true;

    authService
      .verifyEmail(token)
      .then(() => setStatus("success"))
      .catch((err) => {
        setStatus("error");
        const msg = getErrorMessage(err);
        // Không hiển thị lỗi nội bộ (database error, server error) cho user —
        // thay bằng thông báo generic từ i18n
        const isInternalError = /database|internal server|server error|lỗi cơ sở dữ liệu/i.test(msg);
        setErrorMsg(isInternalError ? "" : msg);
      });
  }, [token]);

  const handleResend = async () => {
    setResendStatus("sending");
    try {
      if (emailFromState) {
        // Dùng public endpoint với email được truyền từ trang đăng ký
        await authService.resendVerificationByEmail(emailFromState);
      } else {
        // Không có email (user vào thẳng /xac-thuc-email) →
        // Redirect sang login để backend tự gửi lại khi token hết hạn
        window.location.href = loginPath;
        return;
      }
      setResendStatus("sent");
    } catch {
      setResendStatus("error");
    }
  };

  const ResendButton = () => (
    <Button
      onClick={handleResend}
      disabled={resendStatus === "sending" || resendStatus === "sent"}
      variant="outline"
      className="w-full"
    >
      {resendStatus === "sending"
        ? t('verifyEmail.resendSending')
        : resendStatus === "sent"
          ? t('verifyEmail.resendSent')
          : t('verifyEmail.resendButton')}
    </Button>
  );

  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10 absolute inset-0 z-0 ">
      <div className="w-full max-w-lg">
        <Card className="overflow-hidden p-0 border-border">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col gap-6 items-center text-center">

              {status === "pending" && (
                <>
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/30">
                    <Mail className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold">{t('verifyEmail.pendingHeading')}</h1>
                    <p className="text-muted-foreground text-balance">
                      {t('verifyEmail.pendingDescription')}
                    </p>
                  </div>
                  <div className="flex flex-col gap-3 w-full">
                    <ResendButton />
                    {resendStatus === "error" && (
                      <p className="text-destructive text-sm">{t('verifyEmail.resendError')}</p>
                    )}
                    <Button asChild variant="ghost" className="w-full">
                      <Link to={loginPath}>{t('verifyEmail.alreadyVerified')}</Link>
                    </Button>
                  </div>
                </>
              )}

              {status === "loading" && (
                <>
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                    <LoaderCircle className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold">{t('verifyEmail.loadingHeading')}</h1>
                    <p className="text-muted-foreground text-balance">
                      {t('verifyEmail.loadingDescription')}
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
                    <h1 className="text-2xl font-bold">{t('verifyEmail.successHeading')}</h1>
                    <p className="text-muted-foreground text-balance">
                      {t('verifyEmail.successDescription')}
                    </p>
                  </div>
                  <div className="flex flex-col gap-3 w-full">
                    <Button asChild className="w-full">
                      <Link to={loginPath}>{t('verifyEmail.goToLogin')}</Link>
                    </Button>
                    <Button asChild variant="outline" className="w-full">
                      <Link to="/">{t('verifyEmail.homeButton')}</Link>
                    </Button>
                  </div>
                </>
              )}

              {status === "error" && (
                <>
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                    <CircleX className="h-8 w-8 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold">{t('verifyEmail.errorHeading')}</h1>
                    <p className="text-muted-foreground text-balance">
                      {errorMsg || t('verifyEmail.errorDescription')}
                    </p>
                  </div>
                  <div className="flex flex-col gap-3 w-full">
                    <ResendButton />
                    {resendStatus === "error" && (
                      <p className="text-destructive text-sm">{t('verifyEmail.resendError')}</p>
                    )}
                    <Button asChild variant="outline" className="w-full">
                      <Link to={loginPath}>{t('verifyEmail.goToLogin')}</Link>
                    </Button>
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
