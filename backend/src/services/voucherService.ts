import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma } from '@prisma/client';
import { SHIPPING_FEE, calculateVoucherDiscount } from '../utils/pricing.js';

export const createVoucher = async (data: {
  code: string;
  type: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING';
  value: number;
  minOrderValue?: number | null;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  usageLimitPerUser?: number | null;
  validFrom: string;
  validTo: string;
  isActive?: boolean;
  isPublic?: boolean;
  categoryIds?: string[];
  productIds?: string[];
}) => {
  const existing = await prisma.voucher.findUnique({ where: { code: data.code } });
  if (existing) throw ApiError.badRequest('Mã giảm giá đã tồn tại');

  const { categoryIds, productIds, validFrom, validTo, value, minOrderValue, maxDiscount, ...rest } = data;

  return prisma.voucher.create({
    data: {
      ...rest,
      value: new Prisma.Decimal(value),
      minOrderValue: minOrderValue != null ? new Prisma.Decimal(minOrderValue) : null,
      maxDiscount: maxDiscount != null ? new Prisma.Decimal(maxDiscount) : null,
      validFrom: new Date(validFrom),
      validTo: new Date(validTo),
      applicableCategories: categoryIds?.length
        ? { create: categoryIds.map((categoryId) => ({ categoryId })) }
        : undefined,
      applicableProducts: productIds?.length
        ? { create: productIds.map((productId) => ({ productId })) }
        : undefined,
    },
    include: { applicableCategories: true, applicableProducts: true },
  });
};

export const updateVoucher = async (
  id: string,
  data: {
    code?: string;
    type?: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING';
    value?: number;
    minOrderValue?: number | null;
    maxDiscount?: number | null;
    usageLimit?: number | null;
    usageLimitPerUser?: number | null;
    validFrom?: string;
    validTo?: string;
    isActive?: boolean;
    isPublic?: boolean;
    categoryIds?: string[];
    productIds?: string[];
  },
) => {
  const voucher = await prisma.voucher.findUnique({ where: { id } });
  if (!voucher) throw ApiError.notFound('Không tìm thấy mã giảm giá');

  if (data.code && data.code !== voucher.code) {
    const existing = await prisma.voucher.findUnique({ where: { code: data.code } });
    if (existing) throw ApiError.badRequest('Mã giảm giá đã tồn tại');
  }

  const { categoryIds, productIds, validFrom, validTo, value, minOrderValue, maxDiscount, ...rest } = data;

  return prisma.$transaction(async (tx) => {
    // Replace category/product associations if provided
    if (categoryIds !== undefined) {
      await tx.voucherCategory.deleteMany({ where: { voucherId: id } });
      if (categoryIds.length > 0) {
        await tx.voucherCategory.createMany({
          data: categoryIds.map((categoryId) => ({ voucherId: id, categoryId })),
        });
      }
    }
    if (productIds !== undefined) {
      await tx.voucherProduct.deleteMany({ where: { voucherId: id } });
      if (productIds.length > 0) {
        await tx.voucherProduct.createMany({
          data: productIds.map((productId) => ({ voucherId: id, productId })),
        });
      }
    }

    return tx.voucher.update({
      where: { id },
      data: {
        ...rest,
        ...(value != null && { value: new Prisma.Decimal(value) }),
        ...(minOrderValue !== undefined && {
          minOrderValue: minOrderValue != null ? new Prisma.Decimal(minOrderValue) : null,
        }),
        ...(maxDiscount !== undefined && {
          maxDiscount: maxDiscount != null ? new Prisma.Decimal(maxDiscount) : null,
        }),
        ...(validFrom && { validFrom: new Date(validFrom) }),
        ...(validTo && { validTo: new Date(validTo) }),
      },
      include: { applicableCategories: true, applicableProducts: true },
    });
  });
};

export const deleteVoucher = async (id: string) => {
  const voucher = await prisma.voucher.findUnique({ where: { id } });
  if (!voucher) throw ApiError.notFound('Không tìm thấy mã giảm giá');

  return prisma.voucher.delete({ where: { id } });
};

export const getVoucherById = async (id: string) => {
  const voucher = await prisma.voucher.findUnique({
    where: { id },
    include: {
      applicableCategories: { include: { category: { select: { id: true, name: true } } } },
      applicableProducts: { include: { product: { select: { id: true, name: true } } } },
    },
  });
  if (!voucher) throw ApiError.notFound('Không tìm thấy mã giảm giá');
  return voucher;
};

export const listVouchers = async (query: {
  page?: string;
  limit?: string;
  search?: string;
  isActive?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.VoucherWhereInput = {};
  if (query.search) {
    where.code = { contains: query.search, mode: 'insensitive' };
  }
  if (query.isActive !== undefined) {
    where.isActive = query.isActive === 'true';
  }

  const [data, total] = await Promise.all([
    prisma.voucher.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
    prisma.voucher.count({ where }),
  ]);

  return { data, total, page, limit };
};

export const listPublicVouchers = async () => {
  const now = new Date();
  return prisma.voucher.findMany({
    where: {
      isActive: true,
      isPublic: true,
      validFrom: { lte: now },
      validTo: { gte: now },
    },
    orderBy: { createdAt: 'desc' },
  });
};

export const validateVoucher = async (userId: string | null, code: string, subtotal: number) => {
  const voucher = await prisma.voucher.findUnique({ where: { code } });
  if (!voucher || !voucher.isActive) throw ApiError.badRequest('Mã giảm giá không hợp lệ hoặc đã bị vô hiệu hóa');

  const now = new Date();
  if (now < voucher.validFrom || now > voucher.validTo) {
    throw ApiError.badRequest('Mã giảm giá đã hết hạn');
  }
  if (voucher.usageLimit && voucher.usedCount >= voucher.usageLimit) {
    throw ApiError.badRequest('Mã giảm giá đã đạt giới hạn sử dụng');
  }
  if (voucher.minOrderValue && subtotal < Number(voucher.minOrderValue)) {
    throw ApiError.badRequest(`Giá trị đơn hàng tối thiểu để áp dụng mã này là ${Number(voucher.minOrderValue).toLocaleString('vi-VN')}₫`);
  }
  // usageLimitPerUser only checks if a userId is present (the user is logged in).
  // Guests skip this check—it will be rechecked in createOrder (by which time the user will be logged in).
  if (voucher.usageLimitPerUser && userId) {
    const userUsageCount = await prisma.voucherUsage.count({
      where: { voucherId: voucher.id, userId },
    });
    if (userUsageCount >= voucher.usageLimitPerUser) {
      throw ApiError.badRequest('Bạn đã đạt giới hạn sử dụng mã giảm giá này');
    }
  }

  // LQ-55 / LQ-56: same function as createOrder, so preview and saved order agree.
  const discountAmount = Number(calculateVoucherDiscount(voucher, new Prisma.Decimal(subtotal), SHIPPING_FEE));

  return {
    valid: true,
    voucher: {
      code: voucher.code,
      type: voucher.type,
      value: voucher.value,
      minOrderValue: voucher.minOrderValue,
      maxDiscount: voucher.maxDiscount,
      discountAmount,
    },
  };
};
