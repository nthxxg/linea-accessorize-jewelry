import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

export const getSetting = async (key: string) => {
  const setting = await prisma.systemSetting.findUnique({ where: { key } });
  return setting;
};

export const getSettings = async (keys?: string[]) => {
  if (keys?.length) {
    return prisma.systemSetting.findMany({ where: { key: { in: keys } } });
  }
  return prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
};

export const upsertSetting = async (key: string, value: string) => {
  return prisma.systemSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
};

export const deleteSetting = async (key: string) => {
  const setting = await prisma.systemSetting.findUnique({ where: { key } });
  if (!setting) throw ApiError.notFound('Không tìm thấy cài đặt hệ thống');
  return prisma.systemSetting.delete({ where: { key } });
};
