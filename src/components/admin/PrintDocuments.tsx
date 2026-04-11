import { useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import {
  Printer,
  ChevronDown,
  FileText,
  Package,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatVND } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface PrintableOrder {
  id: string;
  orderNumber: string;
  orderedAt: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
  };
  items: {
    productName: string;
    variant?: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  paymentMethod: "COD" | "VNPAY" | "CARD";
  paymentStatus: "paid" | "pending" | "refunded";
}

export interface PrintDocumentsProps {
  order: PrintableOrder;
}

type DocType = "invoice" | "delivery" | "label";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const COMPANY = {
  name: "LINEA JEWELRY",
  address: "123 Đồng Khởi, Quận 1, TP. Hồ Chí Minh",
  phone: "+84 28 1234 5678",
  email: "hello@lineajewelry.com",
};

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
}


const DOC_LABELS: Record<DocType, string> = {
  invoice: "Hoá đơn",
  delivery: "Phiếu giao hàng",
  label: "Nhãn vận chuyển",
};

const PAYMENT_LABEL: Record<string, string> = {
  COD: "Thanh toán khi nhận hàng",
  VNPAY: "VNPay"
  
};

const STATUS_LABEL: Record<string, string> = {
  paid: "Đã thanh toán",
  pending: "Chờ thanh toán",
  refunded: "Đã hoàn tiền",
};

// ─── Invoice Template ────────────────────────────────────────────────────────

function InvoiceTemplate({ order }: { order: PrintableOrder }) {
  return (
    <div className="bg-white p-8 font-sans text-[#1A1A1A] min-h-[842px] text-sm leading-relaxed">
      {/* Company header + Invoice title */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-xl font-bold tracking-widest" style={{ color: "hsl(var(--brand))", fontFamily: "serif" }}>
            {COMPANY.name}
          </h1>
          <p className="text-xs text-gray-500 mt-1">{COMPANY.address}</p>
          <p className="text-xs text-gray-500">{COMPANY.phone} · {COMPANY.email}</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-extrabold tracking-widest text-gray-200 uppercase">HOÁ ĐƠN</p>
          <p className="text-xs text-gray-500 mt-1">INV-{order.orderNumber}</p>
        </div>
      </div>

      {/* Invoice details row */}
      <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">Số hoá đơn</p>
          <p className="text-xs font-semibold font-mono">INV-{order.orderNumber}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">Ngày lập</p>
          <p className="text-xs font-semibold">{formatDate(order.orderedAt)}</p>
        </div>
      </div>

      {/* Bill To */}
      <div className="mb-6">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-2">Khách hàng</p>
        <p className="font-semibold">{order.customer.fullName}</p>
        <p className="text-xs text-gray-600">{order.customer.address}</p>
        <p className="text-xs text-gray-600">{order.customer.phone} · {order.customer.email}</p>
      </div>

      {/* Items table */}
      <table className="w-full mb-4 text-xs">
        <thead>
          <tr className="border-b-2 border-gray-200">
            <th className="py-2 text-left text-[10px] uppercase tracking-wider text-gray-400 w-8">#</th>
            <th className="py-2 text-left text-[10px] uppercase tracking-wider text-gray-400">Mô tả</th>
            <th className="py-2 text-center text-[10px] uppercase tracking-wider text-gray-400 w-12">SL</th>
            <th className="py-2 text-right text-[10px] uppercase tracking-wider text-gray-400 w-28">Đơn giá</th>
            <th className="py-2 text-right text-[10px] uppercase tracking-wider text-gray-400 w-28">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, i) => (
            <tr key={i} className="border-b border-gray-100">
              <td className="py-2.5 text-gray-400">{i + 1}</td>
              <td className="py-2.5">
                <p className="font-medium">{item.productName}</p>
                {item.variant && <p className="text-gray-400">{item.variant}</p>}
              </td>
              <td className="py-2.5 text-center">{item.quantity}</td>
              <td className="py-2.5 text-right text-gray-600">{formatVND(item.unitPrice)}</td>
              <td className="py-2.5 text-right font-medium">{formatVND(item.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="flex justify-end mb-6">
        <div className="w-64 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-gray-500">Tạm tính</span>
            <span>{formatVND(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Phí vận chuyển</span>
            <span>{order.shippingFee === 0 ? "Miễn phí" : formatVND(order.shippingFee)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-500">Giảm giá</span>
              <span className="text-green-600">− {formatVND(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t-2 border-gray-200 font-bold text-sm">
            <span>Tổng cộng</span>
            <span style={{ color: "hsl(var(--brand))" }}>{formatVND(order.total)}</span>
          </div>
        </div>
      </div>

      {/* Payment info */}
      <div className="mb-8 p-3 bg-gray-50 rounded text-xs">
        <span className="text-gray-500">Phương thức thanh toán: </span>
        <span className="font-medium">{PAYMENT_LABEL[order.paymentMethod]}</span>
        <span className="mx-2 text-gray-300">|</span>
        <span className="text-gray-500">Trạng thái: </span>
        <span
          className="font-medium"
          style={{ color: order.paymentStatus === "paid" ? "#22c55e" : order.paymentStatus === "refunded" ? "#8b5cf6" : "#f59e0b" }}
        >
          {STATUS_LABEL[order.paymentStatus]}
        </span>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 pt-4 text-center">
        <p className="font-semibold text-sm" style={{ color: "hsl(var(--brand))" }}>Cảm ơn quý khách đã mua hàng!</p>
        <p className="text-xs text-gray-400 mt-1">Sản phẩm có thể đổi trả trong vòng 30 ngày kể từ ngày nhận hàng, kèm bao bì gốc. Sản phẩm khắc chữ không áp dụng đổi trả.</p>
      </div>
    </div>
  );
}

// ─── Delivery Slip Template ───────────────────────────────────────────────────

function DeliverySlipTemplate({ order }: { order: PrintableOrder }) {
  return (
    <div className="bg-white p-8 font-sans text-[#1A1A1A] text-sm leading-relaxed">
      {/* Header */}
      <div className="flex justify-between items-start mb-6 pb-4 border-b-2 border-gray-200">
        <div>
          <h1 className="text-lg font-bold tracking-widest" style={{ color: "hsl(var(--brand))", fontFamily: "serif" }}>
            {COMPANY.name}
          </h1>
          <p className="text-xs text-gray-500">{COMPANY.address}</p>
          <p className="text-xs text-gray-500">{COMPANY.phone}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-extrabold tracking-widest uppercase text-gray-200">PHIẾU GIAO HÀNG</p>
        </div>
      </div>

      {/* Order info */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">Mã đơn hàng</p>
          <p className="text-sm font-semibold font-mono">{order.orderNumber}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">Ngày đặt</p>
          <p className="text-sm font-semibold">{formatDate(order.orderedAt)}</p>
        </div>
      </div>

      {/* Ship To */}
      <div className="mb-6 p-4 border-2 rounded-lg">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-2">Giao đến</p>
        <p className="font-bold text-base">{order.customer.fullName}</p>
        <p className="text-sm text-gray-600 mt-1">{order.customer.address}</p>
        <p className="text-sm text-gray-600">{order.customer.phone}</p>
      </div>

      {/* Items checklist */}
      <div className="mb-6">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-2">Sản phẩm cần đóng gói</p>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b-2 border-gray-200">
              <th className="py-2 text-left text-[10px] uppercase tracking-wider text-gray-400 w-8">#</th>
              <th className="py-2 text-left text-[10px] uppercase tracking-wider text-gray-400">Sản phẩm</th>
              <th className="py-2 text-left text-[10px] uppercase tracking-wider text-gray-400">Phân loại</th>
              <th className="py-2 text-center text-[10px] uppercase tracking-wider text-gray-400 w-12">SL</th>
              <th className="py-2 text-center text-[10px] uppercase tracking-wider text-gray-400 w-12">✓</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, i) => (
              <tr key={i} className="border-b border-gray-100">
                <td className="py-2.5 text-gray-400">{i + 1}</td>
                <td className="py-2.5 font-medium">{item.productName}</td>
                <td className="py-2.5 text-gray-500">{item.variant ?? "—"}</td>
                <td className="py-2.5 text-center">{item.quantity}</td>
                <td className="py-2.5 text-center">
                  <div className="inline-block w-4 h-4 border-2 border-gray-400 rounded-sm" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Special instructions */}
      <div className="mb-8">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-2">Hướng dẫn đặc biệt</p>
        <div className="border border-dashed border-gray-300 rounded p-3 min-h-[48px] text-xs text-gray-400 italic">
          Đính kèm hộp quà và khăn lau trang sức. Xử lý cẩn thận.
        </div>
      </div>

      {/* Signature lines */}
      <div className="grid grid-cols-2 gap-8 pt-4 border-t border-gray-200">
        <div>
          <p className="text-xs text-gray-500 mb-6">Người nhận:</p>
          <div className="border-b border-gray-300" />
          <p className="text-[10px] text-gray-400 mt-1">Chữ ký</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-6">Ngày:</p>
          <div className="border-b border-gray-300" />
          <p className="text-[10px] text-gray-400 mt-1">Ngày nhận hàng</p>
        </div>
      </div>
    </div>
  );
}

// ─── Shipping Label Template ──────────────────────────────────────────────────

function ShippingLabelTemplate({ order }: { order: PrintableOrder }) {
  return (
    <div className="bg-white p-6 font-sans text-[#1A1A1A] text-sm" style={{ width: "100%", aspectRatio: "4/6" }}>
      {/* FROM */}
      <div className="mb-4 pb-3 border-b-2 border-gray-300">
        <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1">NGƯỜI GỬI</p>
        <p className="font-bold text-sm tracking-wider" style={{ color: "hsl(var(--brand))" }}>{COMPANY.name}</p>
        <p className="text-xs text-gray-600">{COMPANY.address}</p>
        <p className="text-xs text-gray-600">{COMPANY.phone}</p>
      </div>

      {/* TO */}
      <div className="mb-4 pb-3 border-b-2 border-gray-800">
        <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1">NGƯỜI NHẬN</p>
        <p className="font-black text-xl leading-tight">{order.customer.fullName}</p>
        <p className="text-sm font-medium mt-1 leading-snug">{order.customer.address}</p>
        <p className="text-sm font-bold mt-1">{order.customer.phone}</p>
      </div>

      {/* Barcode placeholder */}
      <div className="mb-4 overflow-hidden rounded h-12 flex">
        {Array.from({ length: 60 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 h-full"
            style={{ background: i % 3 === 0 ? "#1A1A1A" : i % 3 === 1 ? "#F5F5F5" : "#888" }}
          />
        ))}
      </div>
      <p className="text-[9px] text-center tracking-[0.3em] text-gray-400 mb-4 font-mono">
        {order.orderNumber}
      </p>

      {/* Fragile box */}
      <div className="border-2 border-red-500 rounded p-2 text-center mb-4">
        <p className="text-sm font-black text-red-600 tracking-widest uppercase">⚠ DỄ VỠ</p>
        <p className="text-[10px] text-red-500 uppercase tracking-wider">Xin nhẹ tay</p>
      </div>

      {/* Order # */}
      <div className="text-center text-[10px] text-gray-400">
        <span className="font-mono font-semibold text-gray-600">Đơn hàng #{order.orderNumber}</span>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function PrintDocuments({ order }: PrintDocumentsProps) {
  const { t } = useTranslation("admin");
  const [open, setOpen] = useState(false);
  const [docType, setDocType] = useState<DocType | null>(null);

  function openDoc(type: DocType) {
    setDocType(type);
    setOpen(true);
  }

  function handlePrint() {
    const docFileNames: Record<DocType, string> = {
      invoice: `HOA-DON-INV-${order.orderNumber}`,
      delivery: `PHIEU-GIAO-HANG-${order.orderNumber}`,
      label: `NHAN-VAN-CHUYEN-${order.orderNumber}`,
    };
    const originalTitle = document.title;
    document.title = docType ? docFileNames[docType] : originalTitle;
    window.print();
    window.addEventListener("afterprint", () => {
      document.title = originalTitle;
    }, { once: true });
  }

  const isLabel = docType === "label";
  const maxWidth = isLabel ? "max-w-[420px]" : "max-w-[680px]";

  return (
    <>
      {/* Trigger dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="h-7 px-3 rounded-none text-xs gap-1.5">
            <Printer size={12} />
            {t("orders.print.button")}
            <ChevronDown size={11} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem className="gap-2 text-sm cursor-pointer" onClick={() => openDoc("invoice")}>
            <FileText size={14} /> {t("orders.print.invoice")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2 text-sm cursor-pointer" onClick={() => openDoc("delivery")}>
            <Package size={14} /> {t("orders.print.deliverySlip")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2 text-sm cursor-pointer" onClick={() => openDoc("label")}>
            <Tag size={14} /> {t("orders.print.shippingLabel")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Preview dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className={`${maxWidth} w-full p-0 gap-0 overflow-hidden`}>
          <DialogHeader className="px-5 py-3.5 border-b border-border shrink-0">
            <DialogTitle className="text-sm font-semibold">
              {docType ? DOC_LABELS[docType] : ""} — {t("orders.print.preview")}
            </DialogTitle>
          </DialogHeader>

          {/* Scrollable doc area — this div gets id for @media print isolation */}
          <div id="print-document-root">
            <ScrollArea className="max-h-[70vh]">
              <div className="p-4 bg-muted/30">
                <div className="bg-white shadow-sm border border-border rounded">
                  {docType === "invoice" && <InvoiceTemplate order={order} />}
                  {docType === "delivery" && <DeliverySlipTemplate order={order} />}
                  {docType === "label" && <ShippingLabelTemplate order={order} />}
                </div>
              </div>
            </ScrollArea>
          </div>

          <DialogFooter className="px-5 py-3 border-t border-border gap-2 shrink-0">
            <Button variant="ghost" size="sm" className="rounded-none" onClick={() => setOpen(false)}>
              {t("orders.print.cancel")}
            </Button>
            <Button
              size="sm"
              className="rounded-none gap-2"
              style={{ background: "hsl(var(--brand))", color: "hsl(var(--brand-foreground))" }}
              onClick={handlePrint}
            >
              <Printer size={14} /> {t("orders.print.printAction")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {open && docType && createPortal(
        <div id="print-portal">
          {docType === "invoice" && <InvoiceTemplate order={order} />}
          {docType === "delivery" && <DeliverySlipTemplate order={order} />}
          {docType === "label" && <ShippingLabelTemplate order={order} />}
        </div>,
        document.body
      )}
    </>
  );
}

export default PrintDocuments;
