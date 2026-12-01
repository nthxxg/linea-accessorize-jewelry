import { useEffect, useRef, useState } from "react";
import { useSearchParams, useLocation, useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { authService } from "@/services/authService";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/stores/authStore";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Check from "lucide-react/dist/esm/icons/check";
import CircleX from "lucide-react/dist/esm/icons/circle-x";
import LoaderCircle from "lucide-react/dist/esm/icons/loader-circle";
import Mail from "lucide-react/dist/esm/icons/mail";

type VerifyStatus = "needs-email" | "pending" | "loading" | "success" | "error";
type ResendStatus = "idle" | "sending" | "sent" | "error";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

const VerifyEmail = () => {
  const { t } = useTranslation('auth');
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();

  const token = searchParams.get("token");
  const redirect = searchParams.get("redirect");
  const loginPath = redirect ? `/dang-nhap?redirect=${encodeURIComponent(redirect)}` : "/dang-nhap";

  // Email từ router state — set sau khi vừa register (qua signup-form).
  // Nếu không có (user vào trực tiếp URL hoặc qua hint link từ /dang-nhap), state = "needs-email".
  const emailFromState = (location.state as { email?: string } | null)?.email ?? '';

  const initialStatus: VerifyStatus = token
    ? "loading"
    : emailFromState
      ? "pending"
      : "needs-email";

  const [status, setStatus] = useState<VerifyStatus>(initialStatus);
  const [errorMsg, setErrorMsg] = useState("");
  const [emailInput, setEmailInput] = useState(emailFromState);
  const [resendStatus, setResendStatus] = useState<ResendStatus>("idle");

  // Guard chống React 18 StrictMode double-fire useEffect trong môi trường development.
  // StrictMode mount → unmount → remount component, khiến effect chạy 2 lần.
  // Nếu không có guard, 2 API calls đồng thời cùng token có thể gây lỗi transaction.
  const hasCalledRef = useRef(false);

  // Auto-redirect: user đã đăng nhập + đã verify email + không có token trong URL → về home.
  // (Trường hợp authenticated-but-unverified hiếm gặp vì signin chặn — nhưng nếu có thì để họ
  // vào trang xác minh để xin token mới.)
  useEffect(() => {
    if (!token && isAuthenticated && user?.emailVerifiedAt) {
      navigate('/', { replace: true });
    }
  }, [token, isAuthenticated, user, navigate]);

  useEffect(() => {
    if (!token) return;

    if (hasCalledRef.current) return;
    hasCalledRef.current = true;

    authService
      .verifyEmail(token)
      .then(() => setStatus("success"))
      .catch((err) => {
        setStatus("error");
        const msg = getErrorMessage(err);
        // Không hiển thị lỗi nội bộ (database error, server error) cho user —
        // thay bằng thông báo generic từ i18n.
        const isInternalError = /database|internal server|server error|lỗi cơ sở dữ liệu/i.test(msg);
        setErrorMsg(isInternalError ? "" : msg);
      });
  }, [token]);

  const handleResend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const email = emailInput.trim();
    if (!email || !EMAIL_RE.test(email)) {
      setResendStatus("error");
      return;
    }
    setResendStatus("sending");
    try {
      await authService.resendVerificationByEmail(email);
      setResendStatus("sent");
    } catch {
      setResendStatus("error");
    }
  };

  // QUAN TRỌNG: dùng JSX const thay vì function component lồng trong component.
  // Nếu định nghĩa `const ResendForm = () => (...)` rồi render `<ResendForm />`,
  // mỗi keystroke vào input sẽ tạo function reference mới → React thấy type khác →
  // unmount + remount toàn bộ subtree → input mất focus sau 1 ký tự.
  const resendFormElement = (
    <form onSubmit={handleResend} className="flex flex-col gap-3 w-full">
      <div className="text-left flex flex-col gap-2">
        <Label htmlFor="verify-email-input">{t('verifyEmail.emailLabel')}</Label>
        <Input
          id="verify-email-input"
          type="email"
          value={emailInput}
          onChange={(e) => {
            setEmailInput(e.target.value);
            if (resendStatus !== "idle") setResendStatus("idle");
          }}
          placeholder={t('verifyEmail.emailPlaceholder')}
          disabled={resendStatus === "sending" || resendStatus === "sent"}
          autoComplete="email"
        />
      </div>
      <Button
        type="submit"
        disabled={resendStatus === "sending" || resendStatus === "sent" || !emailInput.trim()}
        className="w-full"
      >
        {resendStatus === "sending"
          ? t('verifyEmail.resendSending')
          : resendStatus === "sent"
            ? t('verifyEmail.resendSent')
            : t('verifyEmail.resendButton')}
      </Button>
      {resendStatus === "error" && (
        <p className="text-destructive text-sm">{t('verifyEmail.resendError')}</p>
      )}
      {resendStatus === "sent" && (
        <p className="text-green-600 dark:text-green-400 text-sm">
          {t('verifyEmail.resendSuccessHint')}
        </p>
      )}
    </form>
  );

  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10 absolute inset-0 z-0 ">
      <div className="w-full max-w-lg">
        <Card className="overflow-hidden p-0 border-border">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col gap-6 items-center text-center">

              {status === "needs-email" && (
                <>
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/30">
                    <Mail className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold">{t('verifyEmail.needsEmailHeading')}</h1>
                    <p className="text-muted-foreground text-balance">
                      {t('verifyEmail.needsEmailDescription')}
                    </p>
                  </div>
                  {resendFormElement}
                  <Button asChild variant="ghost" className="w-full">
                    <Link to={loginPath}>{t('verifyEmail.alreadyVerified')}</Link>
                  </Button>
                </>
              )}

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
                  {resendFormElement}
                  <Button asChild variant="ghost" className="w-full">
                    <Link to={loginPath}>{t('verifyEmail.alreadyVerified')}</Link>
                  </Button>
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
                  {resendFormElement}
                  <Button asChild variant="outline" className="w-full">
                    <Link to={loginPath}>{t('verifyEmail.goToLogin')}</Link>
                  </Button>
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
