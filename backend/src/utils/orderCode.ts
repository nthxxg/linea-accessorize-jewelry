/**
 * Generate order codes in the format: ORD-YYYYMMDD-NNN
 * NNN is a sequential number based on orders created today.
 */
import prisma from '../config/database.js';

export const generateOrderCode = async (): Promise<string> => {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');

  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

  const todayCount = await prisma.order.count({
    where: {
      createdAt: { gte: startOfDay, lt: endOfDay },
    },
  });

  const seq = String(todayCount + 1).padStart(3, '0');
  return `ORD-${dateStr}-${seq}`;
};
