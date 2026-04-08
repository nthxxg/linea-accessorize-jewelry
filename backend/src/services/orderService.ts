import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { generateOrderCode } from '../utils/orderCode.js';
import { Prisma, OrderStatus, PaymentMethod } from '@prisma/client';
import {
  sendOrderConfirmationEmail,
  sendShippingNotificationEmail,
  sendDeliveryConfirmationEmail,
  sendOrderCancellationEmail,
} from './emailService.js';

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
}

export const createOrder = async (userId: string, input: CreateOrderInput) => {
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
          throw ApiError.badRequest(`Product ${item.productId} is not available`);
        }

        let variant = null;
        if (product.hasVariants) {
          if (!item.variantId) {
            throw ApiError.badRequest(`Variant selection is required for ${product.name}`);
          }
          variant = await tx.productVariant.findFirst({
            where: { id: item.variantId, productId: product.id, isActive: true },
            include: { attributes: true },
          });
          if (!variant) {
            throw ApiError.badRequest(`Variant not found for ${product.name}`);
          }
          if (variant.stockQuantity < item.quantity) {
            throw ApiError.badRequest(`Insufficient stock for ${product.name} variant`);
          }
        } else {
          if (product.stockQuantity < item.quantity) {
            throw ApiError.badRequest(`Insufficient stock for ${product.name}`);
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
      const unitPrice = variant
        ? (variant.discountPrice ?? variant.price)
        : (product.discountPrice ?? product.price);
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
      if (!voucher || !voucher.isActive) throw ApiError.badRequest('Invalid voucher code');

      const now = new Date();
      if (now < voucher.validFrom || now > voucher.validTo) {
        throw ApiError.badRequest('Voucher has expired');
      }
      if (voucher.usageLimit && voucher.usedCount >= voucher.usageLimit) {
        throw ApiError.badRequest('Voucher usage limit reached');
      }
      if (voucher.minOrderValue && subtotal.lt(voucher.minOrderValue)) {
        throw ApiError.badRequest(`Minimum order value is ${voucher.minOrderValue}`);
      }

      // Check per-user usage limit
      if (voucher.usageLimitPerUser) {
        const userUsageCount = await tx.voucherUsage.count({
          where: { voucherId: voucher.id, userId },
        });
        if (userUsageCount >= voucher.usageLimitPerUser) {
          throw ApiError.badRequest('You have already used this voucher the maximum number of times');
        }
      }

      if (voucher.type === 'PERCENTAGE') {
        discountAmount = subtotal.mul(voucher.value).div(100);
        if (voucher.maxDiscount && discountAmount.gt(voucher.maxDiscount)) {
          discountAmount = voucher.maxDiscount;
        }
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
        userId,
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
            changedBy: userId,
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
        // Rollup: recalculate product stock as sum of active variant stocks
        const agg = await tx.productVariant.aggregate({
          where: { productId: product.id, isActive: true },
          _sum: { stockQuantity: true },
        });
        await tx.product.update({
          where: { id: product.id },
          data: { stockQuantity: agg._sum.stockQuantity ?? 0 },
        });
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
          staffId: userId,
          orderId: order.id,
          orderItemId: orderItemMap.get(`${product.id}:${variantId ?? ''}`),
        },
      });
    }

    // 7. Clear ordered items from cart
    await tx.cartItem.deleteMany({
      where: {
        userId,
        productId: { in: input.items.map((i) => i.productId) },
      },
    });

    // 8. Record voucher usage
    if (voucherId) {
      await tx.voucherUsage.create({
        data: { voucherId, userId, orderId: order.id },
      });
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
      throw ApiError.badRequest('Insufficient stock — please refresh and try again');
    }
    throw error;
  }

  // Send order confirmation email (fire-and-forget, outside transaction)
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (user?.email) {
    sendOrderConfirmationEmail(user.email, result).catch(() => {});
  }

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
  if (!order) throw ApiError.notFound('Order not found');
  return order;
};

export const cancelMyOrder = async (userId: string, orderId: string) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: { items: true, user: { select: { email: true } } },
  });
  if (!order) throw ApiError.notFound('Order not found');
  if (order.status !== 'PENDING') {
    throw ApiError.badRequest('Only pending orders can be cancelled');
  }

  const result = await cancelOrderTransaction(order, userId);

  // Send cancellation email
  if (order.user?.email) {
    sendOrderCancellationEmail(order.user.email, order).catch(() => {});
  }

  return result;
};

export const adminListOrders = async (query: {
  page?: string;
  limit?: string;
  search?: string;
  status?: string;
  sort?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.OrderWhereInput = {};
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
  if (!order) throw ApiError.notFound('Order not found');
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
  if (!order) throw ApiError.notFound('Order not found');

  const allowed = VALID_TRANSITIONS[order.status];
  if (!allowed.includes(data.status)) {
    throw ApiError.badRequest(`Cannot transition from ${order.status} to ${data.status}`);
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

    // Mark payment as paid when delivered
    if (data.status === 'DELIVERED') {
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

  // Send status-specific email notifications (fire-and-forget)
  const email = order.user?.email;
  if (email) {
    const orderData = { ...order, trackingNumber: data.trackingNumber || order.trackingNumber };
    if (data.status === 'SHIPPING') {
      sendShippingNotificationEmail(email, orderData).catch(() => {});
    } else if (data.status === 'DELIVERED') {
      sendDeliveryConfirmationEmail(email, orderData).catch(() => {});
    }
  }

  return result;
};

export const adminCancelOrder = async (orderId: string, staffId: string) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, user: { select: { email: true } } },
  });
  if (!order) throw ApiError.notFound('Order not found');
  if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
    throw ApiError.badRequest('Can only cancel pending or confirmed orders');
  }

  const result = await cancelOrderTransaction(order, staffId);

  // Send cancellation email
  if (order.user?.email) {
    sendOrderCancellationEmail(order.user.email, order).catch(() => {});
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
        // Rollup product stock
        const agg = await tx.productVariant.aggregate({
          where: { productId: item.productId, isActive: true },
          _sum: { stockQuantity: true },
        });
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: agg._sum.stockQuantity ?? 0 },
        });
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
