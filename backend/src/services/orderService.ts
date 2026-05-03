import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { generateOrderCode } from '../utils/orderCode.js';
import { Prisma, OrderStatus, PaymentMethod } from '@prisma/client';
import {
  sendOrderConfirmationEmail,
  sendOrderCancellationEmail,
  sendOrderDeliveredEmail,
} from './emailService.js';
import { createBulkNotifications, createNotification } from './notificationService.js';
import { rollupProductStock } from './variantService.js';
import { checkAndNotifyLowStock } from './inventoryService.js';
import { env } from '../config/env.js';
import { resolveProductPricing } from '../utils/pricing.js';

interface CreateOrderInput {
  items: Array<{ productId: string; quantity: number; variantId?: string }>;
  paymentMethod: PaymentMethod;
  recipientName: string;
  recipientPhone: string;
  shippingProvince: string;
  shippingDistrict: string;
  shippingWard: string;
  shippingAddress: string;
  notes?: string;
  voucherCode?: string;
  shippingFee?: number;
  guestEmail?: string;
}

export const createOrder = async (userId: string | null, input: CreateOrderInput) => {
  let result;
  try {
  result = await prisma.$transaction(async (tx) => {
    // 1. Validate products and stock
    const products = await Promise.all(
      input.items.map(async (item) => {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          include: { images: { where: { isPrimary: true }, take: 1 } },
        });
        if (!product || product.status !== 'ACTIVE') {
          throw ApiError.badRequest(`Sản phẩm không còn được bán`);
        }

        let variant = null;
        if (product.hasVariants) {
          if (!item.variantId) {
            throw ApiError.badRequest(`Vui lòng chọn biến thể cho sản phẩm "${product.name}"`);
          }
          variant = await tx.productVariant.findFirst({
            where: { id: item.variantId, productId: product.id, isActive: true },
            include: { attributes: true },
          });
          if (!variant) {
            throw ApiError.badRequest(`Không tìm thấy biến thể cho sản phẩm "${product.name}"`);
          }
          if (variant.stockQuantity < item.quantity) {
            throw ApiError.badRequest(`Biến thể của sản phẩm "${product.name}" không đủ tồn kho`);
          }
        } else {
          if (product.stockQuantity < item.quantity) {
            throw ApiError.badRequest(`Sản phẩm "${product.name}" không đủ tồn kho`);
          }
        }

        return { product, variant, quantity: item.quantity, variantId: item.variantId };
      }),
    );

    // 2. Generate order code
    const orderCode = await generateOrderCode();

    // 3. Calculate pricing
    let subtotal = new Prisma.Decimal(0);
    const orderItems = products.map(({ product, variant, quantity, variantId }) => {
      // Discount luôn lấy từ cấp product (xem docs/promotional-price-display-bug-analysis.md)
      const resolved = resolveProductPricing({
        productPrice: product.price,
        productDiscountPrice: product.discountPrice,
        variantPrice: variant?.price ?? null,
      });
      const unitPrice = resolved.discountPrice ?? resolved.price;
      const totalPrice = unitPrice.mul(quantity);
      subtotal = subtotal.add(totalPrice);

      const variantAttributes = variant
        ? JSON.stringify(
            Object.fromEntries(variant.attributes.map((a) => [a.name, a.value])),
          )
        : null;

      return {
        productId: product.id,
        variantId: variantId ?? null,
        productName: product.name,
        productImage: product.images[0]?.url ?? null,
        variantAttributes,
        quantity,
        unitPrice,
        costPrice: variant?.costPrice ?? product.costPrice ?? null,
        totalPrice,
      };
    });

    const shippingFee = new Prisma.Decimal(input.shippingFee ?? 0);
    let discountAmount = new Prisma.Decimal(0);

    // 4. Apply voucher if provided
    let voucherId: string | null = null;
    if (input.voucherCode) {
      const voucher = await tx.voucher.findUnique({ where: { code: input.voucherCode } });
      if (!voucher || !voucher.isActive) throw ApiError.badRequest('Mã giảm giá không hợp lệ hoặc đã bị vô hiệu hóa');

      const now = new Date();
      if (now < voucher.validFrom || now > voucher.validTo) {
        throw ApiError.badRequest('Mã giảm giá đã hết hạn');
      }
      if (voucher.usageLimit && voucher.usedCount >= voucher.usageLimit) {
        throw ApiError.badRequest('Mã giảm giá đã đạt giới hạn sử dụng');
      }
      if (voucher.minOrderValue && subtotal.lt(voucher.minOrderValue)) {
        throw ApiError.badRequest(`Giá trị đơn hàng tối thiểu để áp dụng mã này là ${Number(voucher.minOrderValue).toLocaleString('vi-VN')}₫`);
      }

      // Check per-user usage limit (skip for guest orders)
      if (voucher.usageLimitPerUser && userId) {
        const userUsageCount = await tx.voucherUsage.count({
          where: { voucherId: voucher.id, userId },
        });
        if (userUsageCount >= voucher.usageLimitPerUser) {
          throw ApiError.badRequest('Bạn đã đạt giới hạn sử dụng mã giảm giá này');
        }
      }

      if (voucher.type === 'PERCENTAGE') {
        discountAmount = subtotal.mul(voucher.value).div(100);
      } else if (voucher.type === 'FIXED_AMOUNT') {
        discountAmount = voucher.value;
      } else if (voucher.type === 'FREE_SHIPPING') {
        discountAmount = shippingFee;
      }

      voucherId = voucher.id;
    }

    const totalAmount = subtotal.add(shippingFee).sub(discountAmount);

    // 5. Create order
    const order = await tx.order.create({
      data: {
        orderCode,
        userId: userId ?? undefined,
        guestEmail: userId ? undefined : input.guestEmail,
        subtotal,
        discountAmount,
        shippingFee,
        totalAmount: totalAmount.lt(0) ? new Prisma.Decimal(0) : totalAmount,
        voucherId,
        recipientName: input.recipientName,
        recipientPhone: input.recipientPhone,
        shippingProvince: input.shippingProvince,
        shippingDistrict: input.shippingDistrict,
        shippingWard: input.shippingWard,
        shippingAddress: input.shippingAddress,
        notes: input.notes,
        status: 'PENDING',
        items: { create: orderItems },
        payment: {
          create: {
            method: input.paymentMethod,
            status: 'PENDING',
            amount: totalAmount.lt(0) ? new Prisma.Decimal(0) : totalAmount,
          },
        },
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: 'PENDING',
            changedBy: userId ?? undefined,
          },
        },
      },
      include: { items: true, payment: true },
    });

    // 6. Deduct stock and record inventory transactions
    // Build lookup map: productId:variantId → orderItem.id
    const orderItemMap = new Map(
      order.items.map((oi) => [`${oi.productId}:${oi.variantId ?? ''}`, oi.id]),
    );

    for (const { product, variant, quantity, variantId } of products) {
      if (variant && variantId) {
        // Deduct from variant stock, then rollup to product
        await tx.productVariant.update({
          where: { id: variantId },
          data: { stockQuantity: { decrement: quantity } },
        });
        await rollupProductStock(tx, product.id);
      } else {
        await tx.product.update({
          where: { id: product.id },
          data: { stockQuantity: { decrement: quantity } },
        });
      }
      await tx.inventoryTransaction.create({
        data: {
          productId: product.id,
          variantId: variantId ?? null,
          type: 'ORDER_DEDUCT',
          quantity: -quantity,
          reason: `Order ${orderCode}`,
          staffId: userId ?? undefined,
          orderId: order.id,
          orderItemId: orderItemMap.get(`${product.id}:${variantId ?? ''}`),
        },
      });
      // Fire-and-forget low stock check after deduction
      checkAndNotifyLowStock(product.id).catch((err) =>
        console.error('[Notification] Low stock check failed:', err.message),
      );
    }

    // 7. Clear ordered items from cart (skip for guest — no DB cart)
    if (userId) {
      await tx.cartItem.deleteMany({
        where: {
          userId,
          OR: input.items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId ?? null,
          })),
        },
      });
    }

    // 8. Record voucher usage (VoucherUsage only for authenticated users; global usedCount always incremented)
    if (voucherId) {
      if (userId) {
        await tx.voucherUsage.create({
          data: { voucherId, userId, orderId: order.id },
        });
      }
      await tx.voucher.update({
        where: { id: voucherId },
        data: { usedCount: { increment: 1 } },
      });
    }

    return order;
  });
  } catch (error) {
    // CHECK constraint violation: stock would go negative (race condition safety net)
    if (error instanceof Prisma.PrismaClientKnownRequestError || (error as any)?.message?.includes('stock_non_negative')) {
      throw ApiError.badRequest('Không đủ tồn kho — vui lòng tải lại trang và thử lại');
    }
    throw error;
  }

  // Send order confirmation email (fire-and-forget, outside transaction)
  const recipientEmail = userId
    ? (await prisma.user.findUnique({ where: { id: userId }, select: { email: true } }))?.email
    : input.guestEmail;
  if (recipientEmail) {
    sendOrderConfirmationEmail(recipientEmail, result).catch((err) => console.error('[Email] Order confirmation failed:', err.message));
  }

  // Notify all Admin/Staff about the new order (fire-and-forget)
  prisma.user
    .findMany({
      where: { role: { in: ['ADMIN', 'STAFF'] }, isActive: true },
      select: { id: true },
    })
    .then((staffUsers) => {
      if (staffUsers.length === 0) return;
      const itemCount = result.items.length;
      const totalFormatted = Number(result.totalAmount).toLocaleString('vi-VN');
      return createBulkNotifications(
        staffUsers.map((u) => u.id),
        {
          type: 'NEW_ORDER',
          title: `Đơn hàng mới #${result.orderCode}`,
          message: `${input.recipientName} đặt ${itemCount} sản phẩm, tổng ${totalFormatted}đ (${input.paymentMethod})`,
          linkUrl: `/quan-tri/don-hang/${result.id}`,
        },
      );
    })
    .catch((err) => console.error('[Notification] New order notification failed:', err.message));

  return result;
};

export const getMyOrders = async (
  userId: string,
  query: { page?: string; limit?: string; status?: string },
) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.OrderWhereInput = { userId };
  if (query.status) {
    const statuses = query.status.split('|') as OrderStatus[];
    where.status = statuses.length === 1 ? statuses[0] : { in: statuses };
  }

  const [data, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        items: true,
        payment: { select: { method: true, status: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return { data, total, page, limit };
};

export const getMyOrderDetail = async (userId: string, orderId: string) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: {
      items: true,
      payment: true,
      statusHistory: { orderBy: { createdAt: 'asc' } },
    },
  });
  if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');

  // Compute return window expiry so frontend stays in sync with RETURN_WINDOW_DAYS env var.
  const returnExpiresAt =
    order.status === 'DELIVERED' && order.deliveredAt
      ? new Date(order.deliveredAt.getTime() + env.RETURN_WINDOW_DAYS * 86400000).toISOString()
      : null;

  return { ...order, returnExpiresAt };
};

export const cancelMyOrder = async (userId: string, orderId: string) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: { items: true, user: { select: { email: true } } },
  });
  if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');
  if (order.status !== 'PENDING') {
    throw ApiError.badRequest('Chỉ có thể hủy đơn hàng đang ở trạng thái chờ xử lý');
  }

  const result = await cancelOrderTransaction(order, userId);

  // Send cancellation email (need payment for paymentNote)
  if (order.user?.email) {
    const orderWithPayment = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, payment: true },
    });
    if (orderWithPayment) {
      sendOrderCancellationEmail(order.user.email, orderWithPayment).catch((err) => console.error('[Email] Cancellation failed:', err.message));
    }
  }

  return result;
};

export const adminListOrders = async (query: {
  page?: string;
  limit?: string;
  search?: string;
  status?: string;
  sort?: string;
  dateFrom?: string;
  dateTo?: string;
  userId?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.OrderWhereInput = {};
  if (query.userId) {
    where.userId = query.userId;
  }
  if (query.status) {
    const statuses = query.status.split('|') as OrderStatus[];
    where.status = statuses.length === 1 ? statuses[0] : { in: statuses };
  }
  if (query.search) {
    where.OR = [
      { orderCode: { contains: query.search, mode: 'insensitive' } },
      { recipientName: { contains: query.search, mode: 'insensitive' } },
    ];
  }
  if (query.dateFrom || query.dateTo) {
    where.createdAt = {};
    if (query.dateFrom) {
      (where.createdAt as Prisma.DateTimeFilter).gte = new Date(`${query.dateFrom}T00:00:00.000Z`);
    }
    if (query.dateTo) {
      (where.createdAt as Prisma.DateTimeFilter).lte = new Date(`${query.dateTo}T23:59:59.999Z`);
    }
  }

  const [data, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        items: true,
        payment: { select: { method: true, status: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return { data, total, page, limit };
};

export const adminGetOrderDetail = async (orderId: string) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      user: { select: { id: true, email: true, firstName: true, lastName: true } },
      items: true,
      payment: true,
      statusHistory: {
        orderBy: { createdAt: 'asc' },
        include: { changedByUser: { select: { id: true, firstName: true, lastName: true } } },
      },
    },
  });
  if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');
  return order;
};

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PACKAGING', 'CANCELLED'],
  PACKAGING: ['SHIPPING'],
  SHIPPING: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
  RETURN_REQUESTED: ['RETURNED'],
  RETURNED: [],
};

export const adminUpdateOrderStatus = async (
  orderId: string,
  staffId: string,
  data: { status: OrderStatus; note?: string; trackingNumber?: string },
) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, user: { select: { email: true } } },
  });
  if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');

  const allowed = VALID_TRANSITIONS[order.status];
  if (!allowed.includes(data.status)) {
    throw ApiError.badRequest(`Không thể chuyển trạng thái từ ${order.status} sang ${data.status}`);
  }

  const result = await prisma.$transaction(async (tx) => {
    const updateData: Prisma.OrderUpdateInput = {
      status: data.status,
      statusHistory: {
        create: {
          fromStatus: order.status,
          toStatus: data.status,
          note: data.note,
          changedBy: staffId,
        },
      },
    };

    if (data.trackingNumber) updateData.trackingNumber = data.trackingNumber;

    // Mark payment as paid and record delivery timestamp
    if (data.status === 'DELIVERED') {
      updateData.deliveredAt = new Date();
      await tx.payment.update({
        where: { orderId },
        data: { status: 'PAID', paidAt: new Date() },
      });
    }

    return tx.order.update({
      where: { id: orderId },
      data: updateData,
      include: { items: true, payment: true, statusHistory: { orderBy: { createdAt: 'asc' } } },
    });
  });

  // Send delivery email + notification when order is delivered
  if (data.status === 'DELIVERED' && order.user?.email) {
    sendOrderDeliveredEmail(order.user.email, result as any)
      .catch((err) => console.error('[Email] Delivery confirmation failed:', err.message));

    if (order.userId) {
      createNotification({
        userId: order.userId,
        type: 'ORDER_STATUS',
        title: `Đơn hàng #${order.orderCode} đã giao thành công`,
        message: 'Bạn có 7 ngày để yêu cầu đổi trả và 3 tháng bảo hành cho lỗi sản xuất. Xem chi tiết trong email.',
        linkUrl: `/tai-khoan/don-hang/${orderId}`,
      }).catch((err) => console.error('[Notification] Delivery notification failed:', err.message));
    }
  }

  return result;
};

export const adminCancelOrder = async (orderId: string, staffId: string) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, user: { select: { email: true } } },
  });
  if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');
  if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
    throw ApiError.badRequest('Chỉ có thể hủy đơn hàng ở trạng thái chờ xử lý hoặc đã xác nhận');
  }

  const result = await cancelOrderTransaction(order, staffId);

  // Send cancellation email (need payment for paymentNote)
  if (order.user?.email) {
    const orderWithPayment = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, payment: true },
    });
    if (orderWithPayment) {
      sendOrderCancellationEmail(order.user.email, orderWithPayment).catch((err) => console.error('[Email] Admin cancellation failed:', err.message));
    }
  }

  return result;
};

// Shared cancel logic: restore stock, update status
async function cancelOrderTransaction(
  order: {
    id: string;
    status: OrderStatus;
    orderCode: string;
    items: Array<{ id: string; productId: string; variantId?: string | null; quantity: number }>;
  },
  changedBy: string,
) {
  return prisma.$transaction(async (tx) => {
    // Restore stock
    for (const item of order.items) {
      if (item.variantId) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQuantity: { increment: item.quantity } },
        });
        await rollupProductStock(tx, item.productId);
      } else {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { increment: item.quantity } },
        });
      }
      await tx.inventoryTransaction.create({
        data: {
          productId: item.productId,
          variantId: item.variantId ?? null,
          type: 'RETURN_ADD',
          quantity: item.quantity,
          reason: `Cancelled order ${order.orderCode}`,
          staffId: changedBy,
          orderId: order.id,
          orderItemId: item.id,
        },
      });
    }

    return tx.order.update({
      where: { id: order.id },
      data: {
        status: 'CANCELLED',
        statusHistory: {
          create: {
            fromStatus: order.status,
            toStatus: 'CANCELLED',
            note: 'Order cancelled',
            changedBy,
          },
        },
      },
      include: { items: true, payment: true },
    });
  });
}
