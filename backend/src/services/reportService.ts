import prisma from '../config/database.js';
import { Prisma } from '@prisma/client';

// ─── Date range helper ──────────────────────────────────────────────────────

function parseDateRange(dateFrom?: string, dateTo?: string): { from?: Date; to?: Date } {
  return {
    from: dateFrom ? new Date(dateFrom) : undefined,
    to: dateTo ? new Date(dateTo + 'T23:59:59.999Z') : undefined,
  };
}

function dateFilter(dateFrom?: string, dateTo?: string, field = 'createdAt') {
  const { from, to } = parseDateRange(dateFrom, dateTo);
  if (!from && !to) return {};
  const filter: Record<string, Record<string, Date>> = {};
  filter[field] = {};
  if (from) filter[field].gte = from;
  if (to) filter[field].lte = to;
  return filter;
}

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

export const getRevenueByMonth = async (opts?: { months?: number; dateFrom?: string; dateTo?: string }) => {
  const months = opts?.months ?? 12;
  const { from, to } = parseDateRange(opts?.dateFrom, opts?.dateTo);

  const startDate = from ?? new Date();
  if (!from) {
    startDate.setMonth(startDate.getMonth() - months);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);
  }
  const endDate = to ?? new Date();

  const result = await prisma.$queryRaw<
    Array<{ month: number; year: number; total: number }>
  >`
    SELECT
      EXTRACT(MONTH FROM "createdAt")::int AS month,
      EXTRACT(YEAR FROM "createdAt")::int AS year,
      SUM("totalAmount")::float AS total
    FROM orders
    WHERE "createdAt" >= ${startDate}
      AND "createdAt" <= ${endDate}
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

// ─── Customer Analytics ─────────────────────────────────────────────────────

export const getCustomerAnalytics = async (limit = 20) => {
  const result = await prisma.$queryRaw<
    Array<{
      userId: string;
      firstName: string;
      lastName: string;
      email: string;
      orderCount: number;
      totalSpending: number;
      avgOrderValue: number;
      lastOrderDate: Date | null;
    }>
  >`
    SELECT
      u.id AS "userId",
      u."firstName",
      u."lastName",
      u.email,
      COUNT(o.id)::int AS "orderCount",
      COALESCE(SUM(o."totalAmount"), 0)::float AS "totalSpending",
      COALESCE(AVG(o."totalAmount"), 0)::float AS "avgOrderValue",
      MAX(o."createdAt") AS "lastOrderDate"
    FROM users u
    LEFT JOIN orders o ON o."userId" = u.id AND o.status = 'DELIVERED'
    WHERE u.role = 'CUSTOMER' AND u."isActive" = true
    GROUP BY u.id
    ORDER BY "totalSpending" DESC
    LIMIT ${limit}
  `;

  return result;
};

// ─── Export Report Data ─────────────────────────────────────────────────────

export interface ExportReportOptions {
  sections: string[];
  dateFrom?: string;
  dateTo?: string;
}

export const getExportData = async (opts: ExportReportOptions) => {
  const data: Record<string, unknown> = {};

  const sectionSet = new Set(opts.sections);

  if (sectionSet.has('revenue')) {
    data.revenue = await getRevenueByMonth({ dateFrom: opts.dateFrom, dateTo: opts.dateTo });
  }

  if (sectionSet.has('orders')) {
    const { from, to } = parseDateRange(opts.dateFrom, opts.dateTo);
    const where: Prisma.OrderWhereInput = {};
    if (from || to) {
      where.createdAt = {};
      if (from) where.createdAt.gte = from;
      if (to) where.createdAt.lte = to;
    }
    data.orders = await prisma.order.findMany({
      where,
      select: {
        orderCode: true,
        recipientName: true,
        totalAmount: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 1000,
    });
  }

  if (sectionSet.has('products')) {
    data.topSelling = await getTopSellingProducts(50);
    data.productsByCategory = await getProductsByCategory();
    data.productsByStatus = await getProductsByStatus();
  }

  if (sectionSet.has('customers')) {
    data.customers = await getCustomerAnalytics(50);
  }

  if (sectionSet.has('inventory')) {
    data.inventory = await prisma.product.findMany({
      where: { status: { not: 'DELETED' } },
      select: {
        name: true,
        sku: true,
        stockQuantity: true,
        price: true,
        costPrice: true,
      },
      orderBy: { stockQuantity: 'asc' },
      take: 200,
    });
  }

  return data;
};

/**
 * Converts export data to CSV format.
 */
export const exportToCsv = (data: Record<string, unknown>): string => {
  const lines: string[] = ['LINEA JEWELRY — REPORT EXPORT', `Generated: ${new Date().toISOString()}`, ''];

  if (data.revenue) {
    lines.push('--- REVENUE BY MONTH ---');
    lines.push('Year,Month,Revenue');
    for (const r of data.revenue as Array<{ year: number; month: number; total: number }>) {
      lines.push(`${r.year},${r.month},${r.total}`);
    }
    lines.push('');
  }

  if (data.orders) {
    lines.push('--- ORDER DETAILS ---');
    lines.push('Order Code,Customer,Total,Status,Date');
    for (const o of data.orders as Array<{ orderCode: string; recipientName: string; totalAmount: { toString(): string }; status: string; createdAt: Date }>) {
      lines.push(`${o.orderCode},"${o.recipientName}",${o.totalAmount},${o.status},${new Date(o.createdAt).toISOString().split('T')[0]}`);
    }
    lines.push('');
  }

  if (data.topSelling) {
    lines.push('--- TOP SELLING PRODUCTS ---');
    lines.push('Product,Total Sold');
    for (const p of data.topSelling as Array<{ product: { name: string } | undefined; totalSold: number | null }>) {
      lines.push(`"${p.product?.name ?? 'Unknown'}",${p.totalSold ?? 0}`);
    }
    lines.push('');
  }

  if (data.customers) {
    lines.push('--- CUSTOMER ANALYTICS ---');
    lines.push('Name,Email,Orders,Total Spending,Avg Order Value,Last Order');
    for (const c of data.customers as Array<{ firstName: string; lastName: string; email: string; orderCount: number; totalSpending: number; avgOrderValue: number; lastOrderDate: Date | null }>) {
      lines.push(`"${c.firstName} ${c.lastName}",${c.email},${c.orderCount},${c.totalSpending.toFixed(0)},${c.avgOrderValue.toFixed(0)},${c.lastOrderDate ? new Date(c.lastOrderDate).toISOString().split('T')[0] : 'N/A'}`);
    }
    lines.push('');
  }

  if (data.inventory) {
    lines.push('--- INVENTORY STATUS ---');
    lines.push('Product,SKU,Stock,Price,Cost Price');
    for (const i of data.inventory as Array<{ name: string; sku: string | null; stockQuantity: number; price: { toString(): string }; costPrice: { toString(): string } | null }>) {
      lines.push(`"${i.name}",${i.sku ?? 'N/A'},${i.stockQuantity},${i.price},${i.costPrice ?? 'N/A'}`);
    }
  }

  return lines.join('\n');
};
