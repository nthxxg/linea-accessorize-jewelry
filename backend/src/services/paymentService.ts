import crypto from 'crypto';
import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';
import { sendVNPayPaymentSuccessEmail } from './emailService.js';

interface VNPayCreateInput {
  orderId: string;
  bankCode?: string;
  language?: string;
}

/**
 * Generate VNPay payment URL for an order.
 * Reference: https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html
 */
export const createVNPayUrl = async (userId: string | null, input: VNPayCreateInput, ipAddr: string) => {
  const order = await prisma.order.findFirst({
    where: { id: input.orderId, ...(userId ? { userId } : {}) },
    include: { payment: true },
  });
  if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');
  if (order.payment?.status === 'PAID') throw ApiError.badRequest('Đơn hàng đã được thanh toán');

  const vnpUrl = env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
  const tmnCode = env.VNPAY_TMN_CODE;
  const secretKey = env.VNPAY_SECRET_KEY;
  const returnUrl = env.VNPAY_RETURN_URL;

  if (!tmnCode || !secretKey || !returnUrl) {
    throw ApiError.badRequest('Cổng thanh toán VNPay chưa được cấu hình');
  }

  const date = new Date();
  const createDate = formatVNPayDate(date);
  const orderId = date.getTime().toString(); // VNPay txn ref

  const amount = Number(order.totalAmount) * 100; // VNPay requires amount in VND * 100
  const locale = input.language || 'vn';

  const params: Record<string, string> = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: tmnCode,
    vnp_Locale: locale,
    vnp_CurrCode: 'VND',
    vnp_TxnRef: orderId,
    vnp_OrderInfo: `Payment for order ${order.orderCode}`,
    vnp_OrderType: 'other',
    vnp_Amount: amount.toString(),
    vnp_ReturnUrl: returnUrl,
    vnp_IpAddr: ipAddr,
    vnp_CreateDate: createDate,
  };

  if (input.bankCode) {
    params.vnp_BankCode = input.bankCode;
  }

  // Store VNPay txn ref in payment record
  await prisma.payment.update({
    where: { orderId: order.id },
    data: { transactionId: orderId },
  });

  // Sort params and create HMAC-SHA512 signature
  const sortedParams = sortObject(params);
  const signData = new URLSearchParams(sortedParams).toString();
  const hmac = crypto.createHmac('sha512', secretKey);
  const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

  sortedParams.vnp_SecureHash = signed;
  const paymentUrl = `${vnpUrl}?${new URLSearchParams(sortedParams).toString()}`;

  return { paymentUrl };
};

/**
 * Handle VNPay IPN callback.
 * Verifies signature and updates payment/order status.
 */
export const handleVNPayCallback = async (query: Record<string, string>) => {
  const secureHash = query.vnp_SecureHash;
  const secretKey = env.VNPAY_SECRET_KEY;
  if (!secretKey) return { RspCode: '99', Message: 'VNPay not configured' };

  // Remove hash params for verification
  const verifyParams = { ...query };
  delete verifyParams.vnp_SecureHash;
  delete verifyParams.vnp_SecureHashType;

  const sortedParams = sortObject(verifyParams);
  const signData = new URLSearchParams(sortedParams).toString();
  const hmac = crypto.createHmac('sha512', secretKey);
  const checkSum = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

  // Use timing-safe comparison to prevent timing attacks
  if (
    secureHash.length !== checkSum.length ||
    !crypto.timingSafeEqual(Buffer.from(secureHash, 'hex'), Buffer.from(checkSum, 'hex'))
  ) {
    return { RspCode: '97', Message: 'Invalid signature' };
  }

  const rspCode = query.vnp_ResponseCode;
  const txnRef = query.vnp_TxnRef;

  // Find payment by transaction ID
  const payment = await prisma.payment.findFirst({
    where: { transactionId: txnRef },
    include: { order: true },
  });

  if (!payment) {
    return { RspCode: '01', Message: 'Order not found' };
  }

  if (payment.status === 'PAID') {
    return { RspCode: '02', Message: 'Already paid' };
  }

  if (rspCode === '00') {
    // Payment successful
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'PAID', paidAt: new Date() },
      });
      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          status: 'CONFIRMED',
          statusHistory: {
            create: {
              fromStatus: payment.order.status,
              toStatus: 'CONFIRMED',
              note: 'VNPay payment confirmed',
            },
          },
        },
      });
    });

    // Send VNPay payment success email (fire-and-forget)
    const fullOrder = await prisma.order.findUnique({
      where: { id: payment.orderId },
      include: { items: true, payment: true, user: { select: { email: true } } },
    });
    if (fullOrder) {
      const email = fullOrder.user?.email ?? fullOrder.guestEmail ?? undefined;
      if (email) {
        sendVNPayPaymentSuccessEmail(email, fullOrder).catch((err) =>
          console.error('[Email] VNPay payment success failed:', err.message),
        );
      }
    }

    return { RspCode: '00', Message: 'Success' };
  }

  // Payment failed
  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: 'FAILED' },
  });

  return { RspCode: '00', Message: 'Confirm' };
};

/**
 * Admin: Manually mark a bank transfer or COD payment as paid.
 */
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

/**
 * Admin: Get payment reconciliation data.
 * Lists orders with payment status mismatches or pending payments.
 */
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
    // Flag mismatches. REFUND_PENDING on a CANCELLED order is the expected steady state
    // until admin confirms the refund, so it's NOT a mismatch.
    hasMismatch:
      (p.order.status === 'DELIVERED' && p.status !== 'PAID') ||
      (p.status === 'PAID' && p.order.status === 'CANCELLED') ||
      (p.status === 'REFUND_PENDING' && p.order.status !== 'CANCELLED'),
  }));
};

/**
 * Admin: Confirm an in-progress refund has actually been transferred to the customer.
 * Flips Payment.status REFUND_PENDING → REFUNDED and stamps refundedAt.
 */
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

function formatVNPayDate(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return (
    date.getFullYear().toString() +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    pad(date.getSeconds())
  );
}

function sortObject(obj: Record<string, string>): Record<string, string> {
  return Object.keys(obj)
    .sort()
    .reduce(
      (result, key) => {
        result[key] = obj[key];
        return result;
      },
      {} as Record<string, string>,
    );
}
