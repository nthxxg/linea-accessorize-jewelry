import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

const MAX_ADDRESSES_PER_USER = 10;

export const createAddress = async (
  userId: string,
  data: {
    recipientName: string;
    phone: string;
    province: string;
    provinceCode?: number;
    district: string;
    districtCode?: number;
    ward: string;
    wardCode?: number;
    addressDetail: string;
    isDefault?: boolean;
  },
) => {
  return prisma.$transaction(async (tx) => {
    // Check address limit before any writes
    const existingCount = await tx.userAddress.count({ where: { userId } });
    if (existingCount >= MAX_ADDRESSES_PER_USER) {
      throw ApiError.badRequest(
        `Bạn chỉ có thể lưu tối đa ${MAX_ADDRESSES_PER_USER} địa chỉ. Vui lòng xóa bớt địa chỉ cũ trước khi thêm mới.`,
      );
    }

    // If setting as default, unset all existing defaults
    if (data.isDefault) {
      await tx.userAddress.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    // If this is the user's first address, make it default
    const isDefault = data.isDefault ?? existingCount === 0;

    return tx.userAddress.create({
      data: { ...data, userId, isDefault },
    });
  });
};

export const updateAddress = async (
  userId: string,
  addressId: string,
  data: {
    recipientName?: string;
    phone?: string;
    province?: string;
    provinceCode?: number;
    district?: string;
    districtCode?: number;
    ward?: string;
    wardCode?: number;
    addressDetail?: string;
    isDefault?: boolean;
  },
) => {
  const address = await prisma.userAddress.findFirst({
    where: { id: addressId, userId },
  });
  if (!address) throw ApiError.notFound('Không tìm thấy địa chỉ');

  return prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.userAddress.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.userAddress.update({
      where: { id: addressId },
      data,
    });
  });
};

export const deleteAddress = async (userId: string, addressId: string) => {
  const address = await prisma.userAddress.findFirst({
    where: { id: addressId, userId },
  });
  if (!address) throw ApiError.notFound('Không tìm thấy địa chỉ');

  await prisma.userAddress.delete({ where: { id: addressId } });

  // If deleted address was default, make the first remaining one default
  if (address.isDefault) {
    const first = await prisma.userAddress.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
    if (first) {
      await prisma.userAddress.update({
        where: { id: first.id },
        data: { isDefault: true },
      });
    }
  }
};

export const setDefaultAddress = async (userId: string, addressId: string) => {
  const address = await prisma.userAddress.findFirst({
    where: { id: addressId, userId },
  });
  if (!address) throw ApiError.notFound('Không tìm thấy địa chỉ');

  return prisma.$transaction(async (tx) => {
    await tx.userAddress.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });
    return tx.userAddress.update({
      where: { id: addressId },
      data: { isDefault: true },
    });
  });
};

export const listAddresses = async (userId: string) => {
  return prisma.userAddress.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
};
