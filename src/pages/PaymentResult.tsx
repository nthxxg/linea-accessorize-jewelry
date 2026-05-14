import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Check from "lucide-react/dist/esm/icons/check";
import XCircle from "lucide-react/dist/esm/icons/x-circle";
import AlertTriangle from "lucide-react/dist/esm/icons/alert-triangle";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { Button } from "@/components/ui/button";
import { paymentService } from "@/services/paymentService";
import { orderService } from "@/services/orderService";
import { useAuthStore } from "@/stores/authStore";
import { formatVND } from "@/lib/utils";
import { getErrorMessage } from "@/services/apiClient";
import type { VNPayVerifyReturnResponse } from "@/types/api.types";

// Subset of VNPay response codes we surface to customers.
// Full list: https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html
const VNPAY_RESPONSE_CODE_MESSAGES: Record<string, string> = {
  "00": "Giao dịch thành công",
  "07": "Trừ tiền thành công, giao dịch bị nghi ngờ — vui lòng liên hệ hỗ trợ",
  "09": "Thẻ/Tài khoản chưa đăng ký Internet Banking",
  "10": "Xác thực thông tin thẻ không đúng quá 3 lần",
  "11": "Đã hết hạn chờ thanh toán — vui lòng thử lại",
  "12": "Thẻ/Tài khoản đang bị khoá",
  "13": "Mật khẩu OTP không đúng",
  "24": "Khách hàng đã huỷ giao dịch",
  "51": "Tài khoản không đủ số dư",
  "65": "Vượt quá hạn mức giao dịch trong ngày",
  "75": "Ngân hàng đang bảo trì",
  "79": "Sai mật khẩu thanh toán quá số lần quy định",
  "97": "Chữ ký không hợp lệ",
  "99": "Lỗi không xác định — vui lòng thử lại",
};

const POLL_INTERVAL_MS = 2_000;
const POLL_MAX_TRIES = 5; // 5 × 2s = 10s

type ViewState =
  | { kind: "loading" }
  | { kind: "success"; result: VNPayVerifyReturnResponse }
  | { kind: "pendingTimeout"; result: VNPayVerifyReturnResponse }
  | { kind: "failed"; result: VNPayVerifyReturnResponse }
  | { kind: "invalid"; result: VNPayVerifyReturnResponse | null }
  | { kind: "error"; message: string };

export default function PaymentResult() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [view, setView] = useState<ViewState>({ kind: "loading" });
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    void runVerify();
    return () => {
      cancelledRef.current = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Verify the return-URL signature once. If the IPN hasn't arrived yet (status
   * still PENDING), poll the order endpoint until it transitions or we hit the
   * 10-second timeout, then settle into a stable "still processing" state.
   */
  async function runVerify() {
    let result: VNPayVerifyReturnResponse;
    try {
      result = await paymentService.verifyVNPayReturn(searchParams);
    } catch (err) {
      if (cancelledRef.current) return;
      setView({ kind: "error", message: getErrorMessage(err) });
      return;
    }
    if (cancelledRef.current) return;

    if (!result.isValidSignature) {
      setView({ kind: "invalid", result });
      return;
    }
    if (result.paymentStatus === "PAID") {
      setView({ kind: "success", result });
      return;
    }
    if (result.paymentStatus === "FAILED" || result.paymentStatus === "REFUND_PENDING" || result.paymentStatus === "REFUNDED") {
      setView({ kind: "failed", result });
      return;
    }

    // PENDING — race with IPN. Poll for up to 10s, but only when authenticated
    // (the order detail endpoint requires JWT). Guests skip the poll and go
    // straight to the timeout state with a hint to log in.
    if (result.orderId && isAuthenticated) {
      const settled = await pollForFinalStatus(result.orderId);
      if (cancelledRef.current) return;
      if (settled) {
        setView({ kind: settled === "PAID" ? "success" : "failed", result: { ...result, paymentStatus: settled } });
        return;
      }
    }
    setView({ kind: "pendingTimeout", result });
  }

  async function pollForFinalStatus(orderId: string): Promise<"PAID" | "FAILED" | null> {
    for (let i = 0; i < POLL_MAX_TRIES; i++) {
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
      if (cancelledRef.current) return null;
      try {
        const o = await orderService.getOrder(orderId);
        if (o.paymentStatus === "PAID") return "PAID";
        if (o.paymentStatus === "FAILED" || o.paymentStatus === "REFUND_PENDING") return "FAILED";
      } catch {
        // Tolerate transient network errors during the poll window.
      }
    }
    return null;
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <Header />
      <main className="max-w-2xl mx-auto px-6 py-16">
        {view.kind === "loading" && <LoadingView />}
        {view.kind === "success" && <SuccessView result={view.result} navigate={navigate} />}
        {view.kind === "failed" && <FailedView result={view.result} navigate={navigate} />}
        {view.kind === "pendingTimeout" && <PendingTimeoutView result={view.result} navigate={navigate} />}
        {view.kind === "invalid" && <InvalidSignatureView />}
        {view.kind === "error" && <GenericErrorView message={view.message} />}
      </main>
      <Footer />
    </div>
  );
}

// ─── Sub-views ──────────────────────────────────────────────────────────────

function LoadingView() {
  return (
    <div className="text-center py-20">
      <Loader2 size={48} className="mx-auto text-muted-foreground animate-spin" />
      <p className="font-serif mt-6 text-lg font-light">
        Đang xác nhận thanh toán...
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        Vui lòng giữ nguyên trang trong vài giây.
      </p>
    </div>
  );
}

function SuccessView({
  result,
  navigate,
}: {
  result: VNPayVerifyReturnResponse;
  navigate: ReturnType<typeof useNavigate>;
}) {
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <Check size={32} className="text-green-600" />
      </div>
      <h1 className="font-serif text-2xl font-light mt-6">
        Thanh toán thành công
      </h1>
      {result.orderCode && (
        <p className="font-mono font-semibold text-lg mt-2">Đơn hàng #{result.orderCode}</p>
      )}
      {result.amount && (
        <p className="mt-2 text-sm text-muted-foreground">
          Đã thanh toán: <span className="font-medium text-foreground">{formatVND(result.amount)}</span>
        </p>
      )}
      <p className="mt-4 text-sm text-muted-foreground">
        Cảm ơn bạn! Chúng tôi đã gửi email xác nhận và sẽ bắt đầu chuẩn bị đơn hàng ngay.
      </p>
      <div className="flex flex-col sm:flex-row justify-center gap-3 mt-8">
        <Button variant="outline" size="lg" className="rounded-none" onClick={() => navigate("/")}>Tiếp tục mua sắm</Button>
        {result.orderId && (
          <Button
            size="lg"
            className="rounded-none"
            style={{ backgroundColor: "#9CBCC9", color: "#172D34" }}
            onClick={() => navigate(`/tai-khoan/don-hang/${result.orderId}`)}
          >
            Xem chi tiết đơn hàng
          </Button>
        )}
      </div>
    </div>
  );
}

function FailedView({
  result,
  navigate,
}: {
  result: VNPayVerifyReturnResponse;
  navigate: ReturnType<typeof useNavigate>;
}) {
  const codeMessage = result.vnpResponseCode
    ? VNPAY_RESPONSE_CODE_MESSAGES[result.vnpResponseCode] ?? `Mã lỗi ${result.vnpResponseCode}`
    : "Giao dịch không thành công";
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
        <XCircle size={32} className="text-red-600" />
      </div>
      <h1 className="font-serif text-2xl font-light mt-6">
        Thanh toán không thành công
      </h1>
      {result.orderCode && (
        <p className="font-mono font-semibold text-lg mt-2">Đơn hàng #{result.orderCode}</p>
      )}
      <p className="mt-4 text-sm text-muted-foreground">
        {codeMessage}
        {result.vnpResponseCode && (
          <span className="block text-xs mt-1 opacity-75">Mã VNPay: {result.vnpResponseCode}</span>
        )}
      </p>
      <div className="flex flex-col sm:flex-row justify-center gap-3 mt-8">
        <Button variant="outline" size="lg" className="rounded-none" onClick={() => navigate("/gio-hang")}>Quay lại giỏ hàng</Button>
        {result.orderId && (
          <Button
            size="lg"
            className="rounded-none"
            style={{ backgroundColor: "#9CBCC9", color: "#172D34" }}
            onClick={() => navigate(`/tai-khoan/don-hang/${result.orderId}`)}
          >
            Thanh toán lại
          </Button>
        )}
      </div>
    </div>
  );
}

function PendingTimeoutView({
  result,
  navigate,
}: {
  result: VNPayVerifyReturnResponse;
  navigate: ReturnType<typeof useNavigate>;
}) {
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
        <Loader2 size={32} className="text-amber-600 animate-spin" />
      </div>
      <h1 className="font-serif text-2xl font-light mt-6">
        Vẫn đang xác nhận
      </h1>
      {result.orderCode && (
        <p className="font-mono font-semibold text-lg mt-2">Đơn hàng #{result.orderCode}</p>
      )}
      <p className="mt-4 text-sm text-muted-foreground max-w-md mx-auto">
        Hệ thống đang chờ xác nhận từ VNPay. Vui lòng kiểm tra lại trong{' '}
        <span className="font-medium text-foreground">Đơn hàng của tôi</span> sau ít phút —
        nếu giao dịch thành công, đơn hàng sẽ được cập nhật tự động.
      </p>
      <div className="flex flex-col sm:flex-row justify-center gap-3 mt-8">
        <Button variant="outline" size="lg" className="rounded-none" onClick={() => window.location.reload()}>Tải lại trang</Button>
        {result.orderId && (
          <Button
            size="lg"
            className="rounded-none"
            style={{ backgroundColor: "#9CBCC9", color: "#172D34" }}
            onClick={() => navigate(`/tai-khoan/don-hang/${result.orderId}`)}
          >
            Xem đơn hàng của tôi
          </Button>
        )}
      </div>
    </div>
  );
}

function InvalidSignatureView() {
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
        <AlertTriangle size={32} className="text-red-600" />
      </div>
      <h1 className="font-serif text-2xl font-light mt-6">
        Liên kết thanh toán không hợp lệ
      </h1>
      <p className="mt-4 text-sm text-muted-foreground max-w-md mx-auto">
        Chữ ký bảo mật trên đường dẫn không khớp. Vui lòng quay lại đơn hàng và thử lại.
      </p>
      <div className="flex justify-center gap-3 mt-8">
        <Button variant="outline" size="lg" className="rounded-none" asChild>
          <Link to="/tai-khoan/don-hang">Đơn hàng của tôi</Link>
        </Button>
      </div>
    </div>
  );
}

function GenericErrorView({ message }: { message: string }) {
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
        <AlertTriangle size={32} className="text-red-600" />
      </div>
      <h1 className="font-serif text-2xl font-light mt-6">
        Không thể xác minh thanh toán
      </h1>
      <p className="mt-4 text-sm text-muted-foreground max-w-md mx-auto">{message}</p>
      <div className="flex justify-center gap-3 mt-8">
        <Button variant="outline" size="lg" className="rounded-none" asChild>
          <Link to="/tai-khoan/don-hang">Xem đơn hàng của tôi</Link>
        </Button>
      </div>
    </div>
  );
}
