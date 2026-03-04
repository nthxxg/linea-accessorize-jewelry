import prisma from '../config/database.js';

export const getDashboardCounts = async () => {
  const [users, products, orders, reviews, revenue] = await Promise.all([
    prisma.user.count({ where: { isActive: true } }),
    prisma.product.count({ where: { status: { not: 'DELETED' } } }),
    prisma.order.count(),
    prisma.review.count(),
    prisma.order.aggregate({
      where: { status: { in: ['DELIVERED'] } },
      _sum: { totalAmount: true },
    }),
  ]);

  return {
    users,
    products,
    orders,
    reviews,
    revenue: revenue._sum.totalAmount ?? 0,
  };
};

export const getRevenueByMonth = async (months = 12) => {
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - months);
  startDate.setDate(1);
  startDate.setHours(0, 0, 0, 0);

  const result = await prisma.$queryRaw<
    Array<{ month: number; year: number; total: number }>
  >`
    SELECT
      EXTRACT(MONTH FROM "createdAt")::int AS month,
      EXTRACT(YEAR FROM "createdAt")::int AS year,
      SUM("totalAmount")::float AS total
    FROM orders
    WHERE "createdAt" >= ${startDate}
      AND status = 'DELIVERED'
    GROUP BY year, month
    ORDER BY year ASC, month ASC
  `;

  return result;
};

export const getOrdersByStatus = async () => {
  const result = await prisma.order.groupBy({
    by: ['status'],
    _count: { status: true },
  });

  return result.map((r) => ({
    status: r.status,
    count: r._count.status,
  }));
};

export const getProductsByStatus = async () => {
  const result = await prisma.product.groupBy({
    by: ['status'],
    _count: { status: true },
  });

  return result.map((r) => ({
    status: r.status,
    count: r._count.status,
  }));
};

export const getProductsByCategory = async () => {
  const result = await prisma.category.findMany({
    select: {
      id: true,
      name: true,
      _count: { select: { products: true } },
    },
    orderBy: { name: 'asc' },
  });

  return result.map((r) => ({
    categoryId: r.id,
    categoryName: r.name,
    productCount: r._count.products,
  }));
};

export const getTopSellingProducts = async (limit = 10) => {
  const result = await prisma.orderItem.groupBy({
    by: ['productId'],
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: 'desc' } },
    take: limit,
  });

  const productIds = result.map((r) => r.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true, slug: true, price: true },
  });

  const productMap = new Map(products.map((p) => [p.id, p]));
  return result.map((r) => ({
    product: productMap.get(r.productId),
    totalSold: r._sum.quantity,
  }));
};
