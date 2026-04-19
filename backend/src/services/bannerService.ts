import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

export const createBanner = async (data: {
  title?: string;
  imageUrl: string;
  linkUrl?: string;
  displayOrder?: number;
  isActive?: boolean;
  startDate?: string;
  endDate?: string;
}) => {
  const { startDate, endDate, ...rest } = data;
  return prisma.banner.create({
    data: {
      ...rest,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
    },
  });
};

export const updateBanner = async (
  id: string,
  data: {
    title?: string;
    imageUrl?: string;
    linkUrl?: string;
    displayOrder?: number;
    isActive?: boolean;
    startDate?: string | null;
    endDate?: string | null;
  },
) => {
  const banner = await prisma.banner.findUnique({ where: { id } });
  if (!banner) throw ApiError.notFound('Không tìm thấy banner');

  const { startDate, endDate, ...rest } = data;
  return prisma.banner.update({
    where: { id },
    data: {
      ...rest,
      ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
      ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
    },
  });
};

export const deleteBanner = async (id: string) => {
  const banner = await prisma.banner.findUnique({ where: { id } });
  if (!banner) throw ApiError.notFound('Không tìm thấy banner');
  return prisma.banner.delete({ where: { id } });
};

export const getActiveBanners = async () => {
  const now = new Date();
  return prisma.banner.findMany({
    where: {
      isActive: true,
      OR: [
        { startDate: null, endDate: null },
        { startDate: { lte: now }, endDate: null },
        { startDate: null, endDate: { gte: now } },
        { startDate: { lte: now }, endDate: { gte: now } },
      ],
    },
    orderBy: { displayOrder: 'asc' },
  });
};

export const getAllBanners = async () => {
  return prisma.banner.findMany({ orderBy: { displayOrder: 'asc' } });
};
