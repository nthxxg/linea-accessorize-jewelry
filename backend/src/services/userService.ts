import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma, Role } from '@prisma/client';

const USER_SELECT = {
  id: true,
  email: true,
  username: true,
  firstName: true,
  lastName: true,
  phone: true,
  avatarUrl: true,
  avatarId: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const updateProfile = async (
  userId: string,
  data: { firstName?: string; lastName?: string; phone?: string | null; avatarUrl?: string | null; avatarId?: string | null },
) => {
  return prisma.user.update({
    where: { id: userId },
    data,
    select: USER_SELECT,
  });
};

export const changePassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string,
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng');

  const isMatch = await comparePassword(currentPassword, user.passwordHash);
  if (!isMatch) throw ApiError.badRequest('Mật khẩu hiện tại không đúng');

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash, passwordChangedAt: new Date() }, // LQ-30: invalidate older access tokens
  });

  // Invalidate all refresh tokens to force re-login
  await prisma.refreshToken.deleteMany({ where: { userId } });
};

export const adminCreateUser = async (data: {
  email: string;
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: Role;
}) => {
  const existingEmail = await prisma.user.findUnique({ where: { email: data.email } });
  if (existingEmail) throw ApiError.badRequest('Email đã được đăng ký');

  const existingUsername = await prisma.user.findUnique({ where: { username: data.username } });
  if (existingUsername) throw ApiError.badRequest('Tên đăng nhập đã được sử dụng');

  const passwordHash = await hashPassword(data.password);
  const { password, ...rest } = data;

  return prisma.user.create({
    data: { ...rest, passwordHash, emailVerifiedAt: new Date() },
    select: USER_SELECT,
  });
};

export const adminUpdateUser = async (
  id: string,
  data: {
    firstName?: string;
    lastName?: string;
    phone?: string | null;
    avatarUrl?: string | null;
    avatarId?: string | null;
    role?: Role;
    isActive?: boolean;
  },
) => {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng');

  return prisma.user.update({
    where: { id },
    data,
    select: USER_SELECT,
  });
};

export const adminDeactivateUser = async (id: string) => {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng');

  await prisma.refreshToken.deleteMany({ where: { userId: id } });

  return prisma.user.update({
    where: { id },
    data: { isActive: false },
    select: USER_SELECT,
  });
};

export const getUserById = async (id: string) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { ...USER_SELECT, _count: { select: { orders: true, reviews: true } } },
  });
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng');
  return user;
};

export const listUsers = async (query: {
  page?: string;
  limit?: string;
  search?: string;
  sort?: string;
  role?: string;
  isActive?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.UserWhereInput = {};

  if (query.search) {
    where.OR = [
      { email: { contains: query.search, mode: 'insensitive' } },
      { firstName: { contains: query.search, mode: 'insensitive' } },
      { lastName: { contains: query.search, mode: 'insensitive' } },
      { username: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  if (query.role) {
    const roles = query.role.split('|') as Role[];
    where.role = roles.length === 1 ? roles[0] : { in: roles };
  }

  if (query.isActive !== undefined) {
    where.isActive = query.isActive === 'true';
  }

  const orderBy = parseSort(query.sort) || { createdAt: 'desc' as const };

  const [data, total] = await Promise.all([
    prisma.user.findMany({ where, orderBy, skip, take, select: USER_SELECT }),
    prisma.user.count({ where }),
  ]);

  return { data, total, page, limit };
};

function parseSort(sort?: string): Prisma.UserOrderByWithRelationInput | undefined {
  if (!sort) return undefined;
  const [field, direction] = sort.split(':');
  if (!field) return undefined;
  const dir = direction === 'desc' ? 'desc' : 'asc';
  return { [field]: dir } as Prisma.UserOrderByWithRelationInput;
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export const getUserAnalytics = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng');

  if (user.role === 'CUSTOMER') {
    return getCustomerAnalytics(userId);
  }
  return getStaffAnalytics(userId);
};

async function getCustomerAnalytics(userId: string) {
  const [totalOrdersCount, deliveredStats, recentOrders, lastOrder, reviewCount] = await Promise.all([
    prisma.order.count({ where: { userId } }),
    prisma.order.aggregate({
      where: { userId, status: 'DELIVERED' },
      _sum: { totalAmount: true },
      _avg: { totalAmount: true },
    }),
    prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, orderCode: true, totalAmount: true, status: true, createdAt: true },
    }),
    prisma.order.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    }),
    prisma.review.count({ where: { userId } }),
  ]);

  return {
    type: 'customer' as const,
    totalOrders: totalOrdersCount,
    totalSpending: deliveredStats._sum.totalAmount ?? 0,
    averageOrderValue: deliveredStats._avg.totalAmount ?? 0,
    lastOrderDate: lastOrder?.createdAt ?? null,
    reviewCount,
    recentOrders,
  };
}

async function getStaffAnalytics(userId: string) {
  const [ordersProcessed, inventoryTxCount, grnCount] = await Promise.all([
    prisma.orderStatusHistory.count({ where: { changedBy: userId } }),
    prisma.inventoryTransaction.count({ where: { staffId: userId } }),
    prisma.goodsReceiptNote.count({ where: { staffId: userId } }),
  ]);

  return {
    type: 'staff' as const,
    ordersProcessed,
    inventoryTransactions: inventoryTxCount,
    goodsReceiptNotes: grnCount,
  };
}
