import { useState } from "react";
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

function formatVND(n: number) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(iso));
}

function addDays(iso: string, days: number) {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

const DOC_LABELS: Record<DocType, string> = {
  invoice: "Invoice",
  delivery: "Delivery Slip",
  label: "Shipping Label",
};

const PAYMENT_LABEL: Record<string, string> = {
  COD: "Cash on Delivery",
  VNPAY: "VNPay",
  CARD: "Credit / Debit Card",
};

const STATUS_LABEL: Record<string, string> = {
  paid: "Paid",
  pending: "Pending",
  refunded: "Refunded",
};

// ─── Invoice Template ────────────────────────────────────────────────────────

function InvoiceTemplate({ order }: { order: PrintableOrder }) {
  return (
    <div className="bg-white p-8 font-sans text-[#1A1A1A] min-h-[842px] text-sm leading-relaxed">
      {/* Company header + Invoice title */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-xl font-bold tracking-widest" style={{ color: "hsl(var(--gold))", fontFamily: "serif" }}>
            {COMPANY.name}
          </h1>
          <p className="text-xs text-gray-500 mt-1">{COMPANY.address}</p>
          <p className="text-xs text-gray-500">{COMPANY.phone} · {COMPANY.email}</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-extrabold tracking-widest text-gray-200 uppercase">INVOICE</p>
          <p className="text-xs text-gray-500 mt-1">INV-{order.orderNumber}</p>
        </div>
      </div>

      {/* Invoice details row */}
      <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">Invoice #</p>
          <p className="text-xs font-semibold font-mono">INV-{order.orderNumber}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">Date</p>
          <p className="text-xs font-semibold">{formatDate(order.orderedAt)}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">Due Date</p>
          <p className="text-xs font-semibold">{formatDate(addDays(order.orderedAt, 30))}</p>
        </div>
      </div>

      {/* Bill To */}
      <div className="mb-6">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-2">Bill To</p>
        <p className="font-semibold">{order.customer.fullName}</p>
        <p className="text-xs text-gray-600">{order.customer.address}</p>
        <p className="text-xs text-gray-600">{order.customer.phone} · {order.customer.email}</p>
      </div>

      {/* Items table */}
      <table className="w-full mb-4 text-xs">
        <thead>
          <tr className="border-b-2 border-gray-200">
            <th className="py-2 text-left text-[10px] uppercase tracking-wider text-gray-400 w-8">#</th>
            <th className="py-2 text-left text-[10px] uppercase tracking-wider text-gray-400">Description</th>
            <th className="py-2 text-center text-[10px] uppercase tracking-wider text-gray-400 w-12">Qty</th>
            <th className="py-2 text-right text-[10px] uppercase tracking-wider text-gray-400 w-28">Unit Price</th>
            <th className="py-2 text-right text-[10px] uppercase tracking-wider text-gray-400 w-28">Amount</th>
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
            <span className="text-gray-500">Subtotal</span>
            <span>{formatVND(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Shipping</span>
            <span>{order.shippingFee === 0 ? "Free" : formatVND(order.shippingFee)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-500">Discount</span>
              <span className="text-green-600">− {formatVND(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t-2 border-gray-200 font-bold text-sm">
            <span>Total</span>
            <span style={{ color: "hsl(var(--gold))" }}>{formatVND(order.total)}</span>
          </div>
        </div>
      </div>

      {/* Payment info */}
      <div className="mb-8 p-3 bg-gray-50 rounded text-xs">
        <span className="text-gray-500">Payment Method: </span>
        <span className="font-medium">{PAYMENT_LABEL[order.paymentMethod]}</span>
        <span className="mx-2 text-gray-300">|</span>
        <span className="text-gray-500">Status: </span>
        <span
          className="font-medium"
          style={{ color: order.paymentStatus === "paid" ? "#22c55e" : order.paymentStatus === "refunded" ? "#8b5cf6" : "#f59e0b" }}
        >
          {STATUS_LABEL[order.paymentStatus]}
        </span>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 pt-4 text-center">
        <p className="font-semibold text-sm" style={{ color: "hsl(var(--gold))" }}>Thank you for your purchase!</p>
        <p className="text-xs text-gray-400 mt-1">Items may be returned within 30 days of delivery with original packaging. Custom/engraved items are non-returnable.</p>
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
          <h1 className="text-lg font-bold tracking-widest" style={{ color: "hsl(var(--gold))", fontFamily: "serif" }}>
            {COMPANY.name}
          </h1>
          <p className="text-xs text-gray-500">{COMPANY.address}</p>
          <p className="text-xs text-gray-500">{COMPANY.phone}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-extrabold tracking-widest uppercase text-gray-200">DELIVERY SLIP</p>
        </div>
      </div>

      {/* Order info */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">Order #</p>
          <p className="text-sm font-semibold font-mono">{order.orderNumber}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">Date</p>
          <p className="text-sm font-semibold">{formatDate(order.orderedAt)}</p>
        </div>
      </div>

      {/* Ship To */}
      <div className="mb-6 p-4 border-2 rounded-lg">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-2">Ship To</p>
        <p className="font-bold text-base">{order.customer.fullName}</p>
        <p className="text-sm text-gray-600 mt-1">{order.customer.address}</p>
        <p className="text-sm text-gray-600">{order.customer.phone}</p>
      </div>

      {/* Items checklist */}
      <div className="mb-6">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-2">Items to Pack</p>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b-2 border-gray-200">
              <th className="py-2 text-left text-[10px] uppercase tracking-wider text-gray-400 w-8">#</th>
              <th className="py-2 text-left text-[10px] uppercase tracking-wider text-gray-400">Product</th>
              <th className="py-2 text-left text-[10px] uppercase tracking-wider text-gray-400">Variant</th>
              <th className="py-2 text-center text-[10px] uppercase tracking-wider text-gray-400 w-12">Qty</th>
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
        <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-2">Special Instructions</p>
        <div className="border border-dashed border-gray-300 rounded p-3 min-h-[48px] text-xs text-gray-400 italic">
          Include signature gift box and polishing cloth. Handle with care.
        </div>
      </div>

      {/* Signature lines */}
      <div className="grid grid-cols-2 gap-8 pt-4 border-t border-gray-200">
        <div>
          <p className="text-xs text-gray-500 mb-6">Received by:</p>
          <div className="border-b border-gray-300" />
          <p className="text-[10px] text-gray-400 mt-1">Signature</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-6">Date:</p>
          <div className="border-b border-gray-300" />
          <p className="text-[10px] text-gray-400 mt-1">Date received</p>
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
        <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1">FROM</p>
        <p className="font-bold text-sm tracking-wider" style={{ color: "hsl(var(--gold))" }}>{COMPANY.name}</p>
        <p className="text-xs text-gray-600">{COMPANY.address}</p>
        <p className="text-xs text-gray-600">{COMPANY.phone}</p>
      </div>

      {/* TO */}
      <div className="mb-4 pb-3 border-b-2 border-gray-800">
        <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1">TO</p>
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
        <p className="text-sm font-black text-red-600 tracking-widest uppercase">⚠ FRAGILE</p>
        <p className="text-[10px] text-red-500 uppercase tracking-wider">Handle with Care</p>
      </div>

      {/* Order # */}
      <div className="text-center text-[10px] text-gray-400">
        <span className="font-mono font-semibold text-gray-600">Order #{order.orderNumber}</span>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function PrintDocuments({ order }: PrintDocumentsProps) {
  const [open, setOpen] = useState(false);
  const [docType, setDocType] = useState<DocType | null>(null);

  function openDoc(type: DocType) {
    setDocType(type);
    setOpen(true);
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
            Print
            <ChevronDown size={11} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem className="gap-2 text-sm cursor-pointer" onClick={() => openDoc("invoice")}>
            <FileText size={14} /> Invoice
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2 text-sm cursor-pointer" onClick={() => openDoc("delivery")}>
            <Package size={14} /> Delivery Slip
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2 text-sm cursor-pointer" onClick={() => openDoc("label")}>
            <Tag size={14} /> Shipping Label
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Preview dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className={`${maxWidth} w-full p-0 gap-0 overflow-hidden`}>
          <DialogHeader className="px-5 py-3.5 border-b border-border shrink-0">
            <DialogTitle className="text-sm font-semibold">
              {docType ? DOC_LABELS[docType] : ""} Preview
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
              Cancel
            </Button>
            <Button
              size="sm"
              className="rounded-none gap-2"
              style={{ background: "hsl(var(--gold))", color: "hsl(var(--gold-foreground))" }}
              onClick={() => window.print()}
            >
              <Printer size={14} /> Print
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default PrintDocuments;
