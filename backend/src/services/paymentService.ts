import { ProductCode, VnpLocale, dateFormat, getDateInGMT7 } from 'vnpay';
import type { ReturnQueryFromVNPay } from 'vnpay';
import type { VNPayLogAction, VNPayLogEndpoint } from '@prisma/client';
import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';
import { sendVNPayPaymentSuccessEmail } from './emailService.js';
import { getVnpayClient } from '../utils/vnpayClient.js';
import { generateVnpTxnRef } from '../utils/generateVnpTxnRef.js';

interface VNPayCreateInput {
  orderId: string;
  bankCode?: string;
  language?: 'vn' | 'en';
}

// ─── createVNPayUrl ─────────────────────────────────────────────────────────
// Validates order/payment state, generates a fresh vnp_TxnRef, persists it on
// Payment.transactionId so the IPN can correlate, and returns the signed URL.
// Reference: https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html
export const createVNPayUrl = async (
  userId: string | null,
  input: VNPayCreateInput,
  ipAddr: string,
) => {
  if (!env.VNPAY_RETURN_URL) {
    throw ApiError.badRequest('Cổng thanh toán VNPay chưa được cấu hình (thiếu VNPAY_RETURN_URL)');
  }

  const order = await prisma.order.findFirst({
    where: { id: input.orderId, ...(userId ? { userId } : {}) },
    include: { payment: true },
  });
  if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');
  if (!order.payment) throw ApiError.badRequest('Đơn hàng không có thông tin thanh toán');
  if (order.payment.method !== 'VNPAY') {
    throw ApiError.badRequest('Đơn hàng này không sử dụng phương thức thanh toán VNPay');
  }
  if (order.payment.status === 'PAID') {
    throw ApiError.badRequest('Đơn hàng đã được thanh toán');
  }
  if (order.status !== 'PENDING') {
    throw ApiError.badRequest('Đơn hàng đã được xử lý, không thể tạo URL thanh toán');
  }

  // Each call generates a fresh txnRef. A retry overwrites the previous ref —
  // any late-arriving IPN with the old ref will hit ORDER_NOT_FOUND. Customer
  // is responsible for not paying two URLs simultaneously (see plan §13 A3).
  const txnRef = generateVnpTxnRef(order.orderCode);
  await prisma.payment.update({
    where: { orderId: order.id },
    data: { transactionId: txnRef },
  });

  const vnpay = getVnpayClient();
  const now = new Date();
  const expireMinutes = env.VNPAY_PAYMENT_EXPIRES_MINUTES || 15;
  const expire = new Date(now.getTime() + expireMinutes * 60_000);

  const paymentUrl = vnpay.buildPaymentUrl({
    vnp_Amount: Number(order.totalAmount), // library multiplies by 100
    vnp_IpAddr: ipAddr,
    vnp_TxnRef: txnRef,
    // VNPay's API requires Vietnamese without diacritics here.
    vnp_OrderInfo: `Thanh toan don hang ${order.orderCode} tai Linea Jewelry`,
    vnp_OrderType: ProductCode.Other,
    vnp_ReturnUrl: env.VNPAY_RETURN_URL,
    vnp_Locale: input.language === 'en' ? VnpLocale.EN : VnpLocale.VN,
    // VNPay requires Vietnam time (GMT+7). dateFormat() is a pure formatter
    // that respects the host's TZ — wrap with getDateInGMT7 so values are
    // correct on any deployment (local UTC, Vercel UTC, Render UTC, etc).
    vnp_CreateDate: dateFormat(getDateInGMT7(now)),
    vnp_ExpireDate: dateFormat(getDateInGMT7(expire)),
    ...(input.bankCode ? { vnp_BankCode: input.bankCode } : {}),
  });

  return { paymentUrl };
};

// ─── handleVNPayIpn ─────────────────────────────────────────────────────────
// Authoritative IPN handler. Always logs to VNPayLog (even on rejection) and
// always responds 200 OK with a JSON RspCode body — VNPay treats 200 as IPN
// receipt regardless of business outcome.
export const handleVNPayIpn = async (query: Record<string, string>) => {
  const txnRef = query.vnp_TxnRef ?? '';

  // 1. Verify HMAC signature first (anything else is untrusted).
  let signatureValid = false;
  try {
    const verified = getVnpayClient().verifyIpnCall(query as unknown as ReturnQueryFromVNPay);
    signatureValid = verified.isVerified;
  } catch {
    signatureValid = false;
  }
  if (!signatureValid) {
    await logVNPay({
      payment: null, txnRef, query, signatureValid: false,
      action: 'INVALID_SIGNATURE', rspCode: '97', rspMessage: 'Invalid Checksum',
    });
    return { RspCode: '97', Message: 'Invalid Checksum' };
  }

  // 2. Find the payment via vnp_TxnRef.
  const payment = await prisma.payment.findFirst({
    where: { transactionId: txnRef },
    include: { order: true },
  });
  if (!payment) {
    await logVNPay({
      payment: null, txnRef, query, signatureValid: true,
      action: 'ORDER_NOT_FOUND', rspCode: '01', rspMessage: 'Order not found',
    });
    return { RspCode: '01', Message: 'Order not found' };
  }

  // 3. Amount sanity check (defends against gateway/database divergence).
  const expectedX100 = Math.round(Number(payment.amount) * 100);
  const receivedX100 = Number(query.vnp_Amount);
  if (!Number.isFinite(receivedX100) || expectedX100 !== receivedX100) {
    await logVNPay({
      payment, txnRef, query, signatureValid: true,
      action: 'AMOUNT_MISMATCH', rspCode: '04', rspMessage: 'Invalid amount',
    });
    return { RspCode: '04', Message: 'Invalid amount' };
  }

  // 4. Idempotency: this txnRef was already processed.
  if (payment.status === 'PAID') {
    await logVNPay({
      payment, txnRef, query, signatureValid: true,
      action: 'DUPLICATE', rspCode: '02', rspMessage: 'Order already confirmed',
    });
    return { RspCode: '02', Message: 'Order already confirmed' };
  }

  // 5. Edge case A4: customer paid AFTER order was cancelled.
  // Money is in but order can't be fulfilled — flag for refund.
  if (payment.order.status === 'CANCELLED' && query.vnp_ResponseCode === '00') {
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'REFUND_PENDING' },
      });
      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          internalNotes: appendNote(
            payment.order.internalNotes,
            `[VNPAY ${new Date().toISOString()}] Khách thanh toán SAU KHI đơn đã huỷ — cần hoàn tiền (txnRef: ${txnRef})`,
          ),
        },
      });
    });
    await logVNPay({
      payment, txnRef, query, signatureValid: true,
      action: 'PAID_AFTER_CANCEL', rspCode: '02', rspMessage: 'Order already cancelled — refund pending',
    });
    return { RspCode: '02', Message: 'Order already cancelled' };
  }

  // 6. Decide success vs failure from VNPay's two status fields.
  // Plan §13 H4: require BOTH '00' to mark fully PAID.
  // Plan §13 H3: code 07 (debited but flagged) — still mark PAID but flag for review.
  const isFullSuccess =
    query.vnp_ResponseCode === '00' && query.vnp_TransactionStatus === '00';
  const isFlaggedPaid = query.vnp_ResponseCode === '07';

  if (isFullSuccess || isFlaggedPaid) {
    // Idempotency-safe transition with updateMany guard (plan §5.4).
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.payment.updateMany({
        where: { id: payment.id, status: 'PENDING' },
        data: { status: 'PAID', paidAt: new Date() },
      });
      if (updated.count === 0) return { won: false };

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          status: 'CONFIRMED',
          ...(isFlaggedPaid && {
            internalNotes: appendNote(
              payment.order.internalNotes,
              `[VNPAY ${new Date().toISOString()}] Mã 07 — kiểm tra giao dịch trên VNPay merchant portal`,
            ),
          }),
          statusHistory: {
            create: {
              fromStatus: payment.order.status,
              toStatus: 'CONFIRMED',
              note: isFlaggedPaid
                ? 'VNPay IPN xác nhận (mã 07 — cần review)'
                : 'VNPay IPN xác nhận',
            },
          },
        },
      });
      return { won: true };
    });

    if (!result.won) {
      await logVNPay({
        payment, txnRef, query, signatureValid: true,
        action: 'DUPLICATE', rspCode: '02', rspMessage: 'Order already confirmed (race)',
      });
      return { RspCode: '02', Message: 'Order already confirmed' };
    }

    // Fire-and-forget email (must not block IPN response).
    void prisma.order
      .findUnique({
        where: { id: payment.orderId },
        include: { items: true, payment: true, user: { select: { email: true } } },
      })
      .then((fullOrder) => {
        if (!fullOrder) return;
        const email = fullOrder.user?.email ?? fullOrder.guestEmail ?? null;
        if (email) {
          sendVNPayPaymentSuccessEmail(email, fullOrder).catch((err) =>
            console.error('[Email] VNPay payment success failed:', err.message),
          );
        }
      })
      .catch((err) => console.error('[VNPay IPN] post-commit email lookup failed:', err));

    await logVNPay({
      payment, txnRef, query, signatureValid: true,
      action: 'MARKED_PAID', rspCode: '00', rspMessage: 'Confirm Success',
    });
    return { RspCode: '00', Message: 'Confirm Success' };
  }

  // 7. Genuine failure (codes 09, 10, 11, 12, 24, 51, 65, 75, 99, ...).
  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: 'FAILED' },
  });
  await logVNPay({
    payment, txnRef, query, signatureValid: true,
    action: 'PAYMENT_FAILED', rspCode: '00', rspMessage: 'Confirm received',
  });
  return { RspCode: '00', Message: 'Confirm received' };
};

// ─── verifyVNPayReturn ──────────────────────────────────────────────────────
// READ-ONLY display helper for the frontend's /ket-qua-thanh-toan page.
// Verifies signature and returns the current payment state — never mutates DB.
export const verifyVNPayReturn = async (query: Record<string, string>) => {
  const txnRef = query.vnp_TxnRef ?? '';
  let signatureValid = false;
  let messageFromLib = '';
  try {
    const verified = getVnpayClient().verifyReturnUrl(query as unknown as ReturnQueryFromVNPay);
    signatureValid = verified.isVerified;
    messageFromLib = verified.message;
  } catch {
    signatureValid = false;
  }

  const payment = txnRef
    ? await prisma.payment.findFirst({
        where: { transactionId: txnRef },
        include: { order: true },
      })
    : null;

  await logVNPay({
    payment,
    txnRef,
    query,
    signatureValid,
    action: signatureValid ? 'DISPLAY_ONLY' : 'INVALID_SIGNATURE',
    endpoint: 'RETURN',
  });

  return {
    isValidSignature: signatureValid,
    orderId: payment?.order?.id ?? null,
    orderCode: payment?.order?.orderCode ?? null,
    paymentStatus: payment?.status ?? null,
    orderStatus: payment?.order?.status ?? null,
    vnpResponseCode: query.vnp_ResponseCode ?? null,
    amount: payment ? Number(payment.amount) : null,
    message: messageFromLib || (signatureValid ? '' : 'Liên kết thanh toán không hợp lệ'),
  };
};

// ─── manualPaymentUpdate (admin) ────────────────────────────────────────────
// Used by admin to confirm cash receipt for COD or to recover from a missed IPN.
export const manualPaymentUpdate = async (
  orderId: string,
  staffId: string,
  data: { status: 'PAID' | 'FAILED'; note?: string },
) => {
  const payment = await prisma.payment.findUnique({
    where: { orderId },
    include: { order: true },
  });
  if (!payment) throw ApiError.notFound('Không tìm thấy thông tin thanh toán');
  if (payment.status === 'PAID') throw ApiError.badRequest('Thanh toán đã được ghi nhận là thành công');

  return prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { orderId },
      data: {
        status: data.status,
        paidAt: data.status === 'PAID' ? new Date() : undefined,
      },
    });

    if (data.status === 'PAID' && payment.order.status === 'PENDING') {
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'CONFIRMED',
          statusHistory: {
            create: {
              fromStatus: payment.order.status,
              toStatus: 'CONFIRMED',
              note: data.note || 'Manual payment confirmation',
              changedBy: staffId,
            },
          },
        },
      });
    }

    return { success: true };
  });
};

// ─── getReconciliation (admin) ──────────────────────────────────────────────
export const getReconciliation = async (query: { dateFrom?: string; dateTo?: string }) => {
  const where: Record<string, unknown> = {};
  if (query.dateFrom || query.dateTo) {
    where.createdAt = {};
    if (query.dateFrom) (where.createdAt as Record<string, Date>).gte = new Date(query.dateFrom);
    if (query.dateTo) (where.createdAt as Record<string, Date>).lte = new Date(query.dateTo + 'T23:59:59.999Z');
  }

  const payments = await prisma.payment.findMany({
    where,
    include: {
      order: {
        select: {
          id: true,
          orderCode: true,
          totalAmount: true,
          status: true,
          recipientName: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  return payments.map((p) => ({
    paymentId: p.id,
    orderId: p.orderId,
    orderCode: p.order.orderCode,
    recipientName: p.order.recipientName,
    amount: p.amount,
    method: p.method,
    paymentStatus: p.status,
    orderStatus: p.order.status,
    transactionId: p.transactionId,
    paidAt: p.paidAt,
    refundedAt: p.refundedAt,
    createdAt: p.createdAt,
    // REFUND_PENDING on a CANCELLED order is the expected steady state until
    // admin confirms the refund — NOT a mismatch.
    hasMismatch:
      (p.order.status === 'DELIVERED' && p.status !== 'PAID') ||
      (p.status === 'PAID' && p.order.status === 'CANCELLED') ||
      (p.status === 'REFUND_PENDING' && p.order.status !== 'CANCELLED'),
  }));
};

// ─── confirmRefund (admin) ──────────────────────────────────────────────────
export const confirmRefund = async (orderId: string, _staffId: string) => {
  const payment = await prisma.payment.findUnique({ where: { orderId } });
  if (!payment) throw ApiError.notFound('Không tìm thấy thông tin thanh toán');
  if (payment.status !== 'REFUND_PENDING') {
    throw ApiError.badRequest('Chỉ có thể xác nhận hoàn tiền cho thanh toán đang chờ hoàn');
  }
  return prisma.payment.update({
    where: { orderId },
    data: { status: 'REFUNDED', refundedAt: new Date() },
  });
};

// ─── Helpers ────────────────────────────────────────────────────────────────

function appendNote(existing: string | null, append: string): string {
  if (!existing || existing.trim() === '') return append;
  return `${existing}\n${append}`;
}

interface LogVNPayArgs {
  payment: { id: string } | null;
  txnRef: string;
  query: Record<string, string>;
  signatureValid: boolean;
  action: VNPayLogAction;
  rspCode?: string;
  rspMessage?: string;
  endpoint?: VNPayLogEndpoint;
}

async function logVNPay(args: LogVNPayArgs): Promise<void> {
  try {
    await prisma.vNPayLog.create({
      data: {
        paymentId: args.payment?.id ?? null,
        vnpTxnRef: args.txnRef,
        vnpTransactionNo: args.query.vnp_TransactionNo ?? null,
        vnpResponseCode: args.query.vnp_ResponseCode ?? null,
        vnpAmount: args.query.vnp_Amount ?? null,
        rawQuery: args.query,
        signatureValid: args.signatureValid,
        endpoint: args.endpoint ?? 'IPN',
        action: args.action,
        rspCode: args.rspCode ?? null,
        rspMessage: args.rspMessage ?? null,
      },
    });
  } catch (err) {
    // Logging failures must NEVER break the IPN flow.
    console.error('[VNPayLog] Failed to write log:', err);
  }
}
