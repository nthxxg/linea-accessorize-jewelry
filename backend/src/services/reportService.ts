import prisma from '../config/database.js';
import { Prisma } from '@prisma/client';
import ExcelJS from 'exceljs';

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

// Compute the immediately preceding period of equal length.
// prevEnd = from - 1ms; prevStart = prevEnd - (to - from)
function getPreviousPeriodRange(from: Date, to: Date): { prevFrom: Date; prevTo: Date } {
  const duration = to.getTime() - from.getTime();
  const prevTo = new Date(from.getTime() - 1);
  const prevFrom = new Date(prevTo.getTime() - duration);
  return { prevFrom, prevTo };
}

export const getDashboardCounts = async () => {
  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  const [
    customers, products, orders, totalRevenueAgg,
    curMonthRevAgg, prevMonthRevAgg, curMonthOrders, prevMonthOrders,
  ] = await Promise.all([
    prisma.user.count({ where: { isActive: true, role: 'CUSTOMER' } }),
    prisma.product.count({ where: { status: { not: 'DELETED' } } }),
    prisma.order.count(),
    prisma.order.aggregate({
      where: { status: 'DELIVERED' },
      _sum: { totalAmount: true },
    }),
    prisma.order.aggregate({
      where: { status: 'DELIVERED', deliveredAt: { gte: currentMonthStart } },
      _sum: { totalAmount: true },
    }),
    prisma.order.aggregate({
      where: { status: 'DELIVERED', deliveredAt: { gte: previousMonthStart, lte: previousMonthEnd } },
      _sum: { totalAmount: true },
    }),
    prisma.order.count({ where: { createdAt: { gte: currentMonthStart } } }),
    prisma.order.count({ where: { createdAt: { gte: previousMonthStart, lte: previousMonthEnd } } }),
  ]);

  const totalRevenue = Number(totalRevenueAgg._sum.totalAmount ?? 0);
  const curRevenue = Number(curMonthRevAgg._sum.totalAmount ?? 0);
  const prevRevenue = Number(prevMonthRevAgg._sum.totalAmount ?? 0);

  const revenueGrowth = prevRevenue > 0
    ? ((curRevenue - prevRevenue) / prevRevenue) * 100
    : (curRevenue > 0 ? 100 : 0);

  const orderGrowth = prevMonthOrders > 0
    ? ((curMonthOrders - prevMonthOrders) / prevMonthOrders) * 100
    : (curMonthOrders > 0 ? 100 : 0);

  return {
    totalRevenue,
    totalOrders: orders,
    totalCustomers: customers,
    totalProducts: products,
    revenueGrowth: Math.round(revenueGrowth * 10) / 10,
    orderGrowth: Math.round(orderGrowth * 10) / 10,
  };
};

export const getRevenueByDay = async (opts?: { dateFrom?: string; dateTo?: string }) => {
  const { from, to } = parseDateRange(opts?.dateFrom, opts?.dateTo);
  const startDate = from ?? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const endDate = to ?? new Date();

  const result = await prisma.$queryRaw<
    Array<{ date: string; revenue: number }>
  >`
    SELECT
      DATE("deliveredAt")::text AS date,
      COALESCE(SUM("totalAmount"), 0)::float AS revenue
    FROM orders
    WHERE "deliveredAt" >= ${startDate}
      AND "deliveredAt" <= ${endDate}
      AND status = 'DELIVERED'
    GROUP BY DATE("deliveredAt")
    ORDER BY date ASC
  `;

  return result;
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
      EXTRACT(MONTH FROM "deliveredAt")::int AS month,
      EXTRACT(YEAR FROM "deliveredAt")::int AS year,
      SUM("totalAmount")::float AS total
    FROM orders
    WHERE "deliveredAt" >= ${startDate}
      AND "deliveredAt" <= ${endDate}
      AND status = 'DELIVERED'
    GROUP BY year, month
    ORDER BY year ASC, month ASC
  `;

  return result;
};

// Revenue for a given [start, end] window, one row per calendar day.
// Days with no DELIVERED orders are returned as revenue 0 so the chart can render a continuous line.
// Grouped by Order.deliveredAt — revenue is recognized on the day the order is delivered to the customer.
const revenueForRange = async (start: Date, end: Date) => {
  const rows = await prisma.$queryRaw<Array<{ date: string; revenue: number; orderCount: number }>>`
    SELECT
      DATE("deliveredAt")::text AS date,
      COALESCE(SUM("totalAmount"), 0)::float AS revenue,
      COUNT(id)::int AS "orderCount"
    FROM orders
    WHERE "deliveredAt" >= ${start}
      AND "deliveredAt" <= ${end}
      AND status = 'DELIVERED'
    GROUP BY DATE("deliveredAt")
    ORDER BY date ASC
  `;

  // Build a continuous array of days so the chart aligns current/previous series by index.
  const map = new Map(rows.map((r) => [r.date, r]));
  const out: Array<{ date: string; revenue: number; orderCount: number }> = [];
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
  const endDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  while (cursor <= endDay) {
    const key = cursor.toISOString().split('T')[0];
    const existing = map.get(key);
    out.push({
      date: key,
      revenue: existing ? existing.revenue : 0,
      orderCount: existing ? existing.orderCount : 0,
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return out;
};

export interface RevenueComparisonResponse {
  current: Array<{ date: string; revenue: number; orderCount: number }>;
  previous?: Array<{ date: string; revenue: number; orderCount: number }>;
  summary: {
    currentTotal: number;
    previousTotal: number | null;
    growthPct: number | null;
    currentOrders: number;
    previousOrders: number | null;
    avgOrderValue: number;
    currentRange: { from: string; to: string };
    previousRange: { from: string; to: string } | null;
  };
}

export const getRevenueByDayWithComparison = async (opts: {
  dateFrom?: string;
  dateTo?: string;
  compare?: boolean;
}): Promise<RevenueComparisonResponse> => {
  const { from, to } = parseDateRange(opts.dateFrom, opts.dateTo);
  const endDate = to ?? new Date();
  const startDate = from ?? new Date(endDate.getTime() - 29 * 24 * 60 * 60 * 1000);

  const prevRange = opts.compare ? getPreviousPeriodRange(startDate, endDate) : null;

  // Run current + previous queries in parallel to avoid a waterfall.
  const [current, previous] = await Promise.all([
    revenueForRange(startDate, endDate),
    prevRange ? revenueForRange(prevRange.prevFrom, prevRange.prevTo) : Promise.resolve(undefined),
  ]);

  const sum = (xs: Array<{ revenue: number; orderCount: number }>) =>
    xs.reduce((acc, x) => ({ revenue: acc.revenue + x.revenue, orders: acc.orders + x.orderCount }), { revenue: 0, orders: 0 });

  const cur = sum(current);
  const prev = previous ? sum(previous) : null;

  let growthPct: number | null = null;
  if (prev) {
    if (prev.revenue > 0) {
      growthPct = ((cur.revenue - prev.revenue) / prev.revenue) * 100;
      growthPct = Math.round(growthPct * 10) / 10;
    } else if (cur.revenue === 0) {
      growthPct = 0;
    } else {
      growthPct = null; // previous zero, current >0 → "—" rather than +Infinity%
    }
  }

  return {
    current,
    previous,
    summary: {
      currentTotal: cur.revenue,
      previousTotal: prev ? prev.revenue : null,
      growthPct,
      currentOrders: cur.orders,
      previousOrders: prev ? prev.orders : null,
      avgOrderValue: cur.orders > 0 ? cur.revenue / cur.orders : 0,
      currentRange: {
        from: startDate.toISOString().split('T')[0],
        to: endDate.toISOString().split('T')[0],
      },
      previousRange: prevRange
        ? {
            from: prevRange.prevFrom.toISOString().split('T')[0],
            to: prevRange.prevTo.toISOString().split('T')[0],
          }
        : null,
    },
  };
};

export const getRevenueByCategory = async (opts?: { dateFrom?: string; dateTo?: string }) => {
  const { from, to } = parseDateRange(opts?.dateFrom, opts?.dateTo);
  const endDate = to ?? new Date();
  const startDate = from ?? new Date(endDate.getTime() - 29 * 24 * 60 * 60 * 1000);

  const rows = await prisma.$queryRaw<
    Array<{ categoryId: string; category: string; revenue: number; orderCount: number }>
  >`
    SELECT
      c.id AS "categoryId",
      c.name AS category,
      COALESCE(SUM(oi."totalPrice"), 0)::float AS revenue,
      COUNT(DISTINCT o.id)::int AS "orderCount"
    FROM categories c
    LEFT JOIN products p ON p."categoryId" = c.id
    LEFT JOIN order_items oi ON oi."productId" = p.id
    LEFT JOIN orders o ON o.id = oi."orderId"
      AND o.status = 'DELIVERED'
      AND o."deliveredAt" >= ${startDate}
      AND o."deliveredAt" <= ${endDate}
    GROUP BY c.id, c.name
    HAVING COALESCE(SUM(oi."totalPrice"), 0) > 0
    ORDER BY revenue DESC
  `;

  return rows;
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
      _count: {
        select: {
          products: {
            where: { status: { not: 'DELETED' } },
          },
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  return result
    .map((r) => ({ category: r.name, count: r._count.products }))
    .filter((r) => r.count > 0);
};

export const getTopSellingProducts = async (limit = 10) => {
  // Only count items from DELIVERED orders — revenue is recognized on delivery,
  // and PENDING/CANCELLED order lines should not pollute "top selling".
  const result = await prisma.$queryRaw<
    Array<{ productId: string; totalQuantity: number; totalRevenue: number }>
  >`
    SELECT
      oi."productId" AS "productId",
      SUM(oi.quantity)::int AS "totalQuantity",
      SUM(oi."totalPrice")::float AS "totalRevenue"
    FROM order_items oi
    JOIN orders o ON o.id = oi."orderId"
    WHERE o.status = 'DELIVERED'
    GROUP BY oi."productId"
    ORDER BY "totalQuantity" DESC
    LIMIT ${limit}
  `;

  const productIds = result.map((r) => r.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: {
      id: true,
      name: true,
      images: { where: { isPrimary: true }, select: { url: true }, take: 1 },
    },
  });

  const productMap = new Map(products.map((p) => [p.id, p]));
  return result.map((r) => {
    const product = productMap.get(r.productId);
    return {
      productId: r.productId,
      productName: product?.name ?? 'Sản phẩm không tìm thấy',
      totalQuantity: r.totalQuantity,
      totalRevenue: r.totalRevenue,
      imageUrl: product?.images?.[0]?.url ?? null,
    };
  });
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
      MAX(o."deliveredAt") AS "lastOrderDate"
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
    // Include any order that had activity in the period — either placed (createdAt)
    // or delivered (deliveredAt) within the range. This keeps the sheet consistent
    // with the revenue sheet (which is grouped by deliveredAt) without losing
    // visibility into orders newly placed in the period.
    const where: Prisma.OrderWhereInput = {};
    if (from || to) {
      const createdRange: Prisma.DateTimeFilter = {};
      const deliveredRange: Prisma.DateTimeFilter = {};
      if (from) {
        createdRange.gte = from;
        deliveredRange.gte = from;
      }
      if (to) {
        createdRange.lte = to;
        deliveredRange.lte = to;
      }
      where.OR = [
        { createdAt: createdRange },
        { deliveredAt: deliveredRange },
      ];
    }
    data.orders = await prisma.order.findMany({
      where,
      select: {
        orderCode: true,
        recipientName: true,
        recipientPhone: true,
        guestEmail: true,
        user: { select: { email: true } },
        items: { select: { quantity: true } },
        subtotal: true,
        discountAmount: true,
        voucher: { select: { code: true } },
        shippingFee: true,
        totalAmount: true,
        status: true,
        payment: { select: { method: true, status: true } },
        createdAt: true,
        deliveredAt: true,
        trackingNumber: true,
        shippingAddress: true,
        shippingWard: true,
        shippingDistrict: true,
        shippingProvince: true,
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

// ─── XLSX Export ────────────────────────────────────────────────────────────

// Excel number formats. ExcelJS applies these per-cell so values stay numeric
// (sortable, summable) while displaying with units.
const VND_FORMAT = '#,##0 ₫';
const DATE_FORMAT = 'dd/mm/yyyy';
const DATETIME_FORMAT = 'dd/mm/yyyy hh:mm';

const ORDER_STATUS_VI: Record<string, string> = {
  PENDING: 'Chờ xử lý',
  CONFIRMED: 'Đã xác nhận',
  PACKAGING: 'Đang đóng gói',
  SHIPPING: 'Đang giao hàng',
  DELIVERED: 'Đã giao hàng',
  CANCELLED: 'Đã hủy',
  RETURN_REQUESTED: 'Yêu cầu đổi trả',
  RETURNED: 'Đã trả hàng',
};

const PAYMENT_STATUS_VI: Record<string, string> = {
  PENDING: 'Chưa thanh toán',
  PAID: 'Đã thanh toán',
  FAILED: 'Thất bại',
  REFUNDED: 'Đã hoàn tiền',
};

const PAYMENT_METHOD_VI: Record<string, string> = {
  COD: 'Thanh toán khi nhận hàng',
  VNPAY: 'VNPay',
  BANK_TRANSFER: 'Chuyển khoản',
};

const PRODUCT_STATUS_VI: Record<string, string> = {
  DRAFT: 'Bản nháp',
  PENDING_APPROVAL: 'Chờ duyệt',
  ACTIVE: 'Đang bán',
  INACTIVE: 'Tạm ẩn',
  DELETED: 'Đã xóa',
};

const formatDay = (d: Date | string | null): string => {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  return date.toISOString().split('T')[0];
};

const toDate = (d: Date | string | null | undefined): Date | null => {
  if (!d) return null;
  return typeof d === 'string' ? new Date(d) : d;
};

const formatAddress = (parts: {
  shippingAddress: string;
  shippingWard: string;
  shippingDistrict: string;
  shippingProvince: string;
}): string =>
  [parts.shippingAddress, parts.shippingWard, parts.shippingDistrict, parts.shippingProvince]
    .filter(Boolean)
    .join(', ');

const styleHeader = (ws: ExcelJS.Worksheet) => {
  const row = ws.getRow(1);
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF9CBCC9' } };
  row.alignment = { vertical: 'middle', horizontal: 'left' };
  row.height = 20;
};

const autoSizeColumns = (ws: ExcelJS.Worksheet, maxWidth = 60) => {
  ws.columns.forEach((col) => {
    let maxLen = 10;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      let display: string;
      if (cell.value instanceof Date) {
        display = '00/00/0000 00:00';
      } else if (typeof cell.value === 'number') {
        display = cell.value.toLocaleString('en-US') + ' ₫';
      } else {
        display = String(cell.value ?? '');
      }
      if (display.length > maxLen) maxLen = Math.min(display.length, maxWidth);
    });
    col.width = maxLen + 2;
  });
};

// Apply Excel cell format to every data cell in a column (skipping the header row).
const applyColumnFormat = (ws: ExcelJS.Worksheet, colIndex: number, numFmt: string) => {
  ws.getColumn(colIndex).eachCell?.({ includeEmpty: false }, (cell, rowNumber) => {
    if (rowNumber > 1) cell.numFmt = numFmt;
  });
};

export const exportToXlsx = async (data: Record<string, unknown>): Promise<Buffer> => {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Linea Jewelry';
  wb.created = new Date();

  if (data.revenue) {
    const ws = wb.addWorksheet('Doanh thu');
    ws.addRow(['Năm', 'Tháng', 'Doanh thu']);
    for (const r of data.revenue as Array<{ year: number; month: number; total: number }>) {
      ws.addRow([r.year, r.month, r.total]);
    }
    styleHeader(ws);
    applyColumnFormat(ws, 3, VND_FORMAT);
    autoSizeColumns(ws);
  }

  if (data.orders) {
    type OrderRow = {
      orderCode: string;
      recipientName: string;
      recipientPhone: string;
      guestEmail: string | null;
      user: { email: string } | null;
      items: Array<{ quantity: number }>;
      subtotal: unknown;
      discountAmount: unknown;
      voucher: { code: string } | null;
      shippingFee: unknown;
      totalAmount: unknown;
      status: string;
      payment: { method: string; status: string } | null;
      createdAt: Date;
      deliveredAt: Date | null;
      trackingNumber: string | null;
      shippingAddress: string;
      shippingWard: string;
      shippingDistrict: string;
      shippingProvince: string;
    };
    const ws = wb.addWorksheet('Đơn hàng');
    ws.addRow([
      'Mã đơn',
      'Khách hàng',
      'SĐT',
      'Email',
      'Số SP',
      'Tạm tính',
      'Giảm giá',
      'Mã voucher',
      'Phí vận chuyển',
      'Tổng tiền',
      'Trạng thái',
      'TT thanh toán',
      'Phương thức TT',
      'Ngày tạo',
      'Ngày giao',
      'Mã vận đơn',
      'Địa chỉ giao',
    ]);
    for (const o of data.orders as OrderRow[]) {
      const totalQty = o.items.reduce((sum, it) => sum + it.quantity, 0);
      ws.addRow([
        o.orderCode,
        o.recipientName,
        o.recipientPhone,
        o.user?.email ?? o.guestEmail ?? '',
        totalQty,
        Number(o.subtotal),
        Number(o.discountAmount),
        o.voucher?.code ?? '',
        Number(o.shippingFee),
        Number(o.totalAmount),
        ORDER_STATUS_VI[o.status] ?? o.status,
        o.payment ? (PAYMENT_STATUS_VI[o.payment.status] ?? o.payment.status) : '—',
        o.payment ? (PAYMENT_METHOD_VI[o.payment.method] ?? o.payment.method) : '—',
        toDate(o.createdAt),
        toDate(o.deliveredAt),
        o.trackingNumber ?? '',
        formatAddress(o),
      ]);
    }
    styleHeader(ws);
    // Currency columns: 6=Tạm tính, 7=Giảm giá, 9=Phí VC, 10=Tổng tiền
    [6, 7, 9, 10].forEach((c) => applyColumnFormat(ws, c, VND_FORMAT));
    // Date columns: 14=Ngày tạo, 15=Ngày giao
    [14, 15].forEach((c) => applyColumnFormat(ws, c, DATETIME_FORMAT));
    autoSizeColumns(ws);
  }

  if (data.topSelling) {
    const ws = wb.addWorksheet('Sản phẩm bán chạy');
    ws.addRow(['Sản phẩm', 'Số lượng bán', 'Doanh thu']);
    for (const p of data.topSelling as Array<{ productName: string; totalQuantity: number; totalRevenue: number }>) {
      ws.addRow([p.productName ?? 'Không xác định', p.totalQuantity ?? 0, p.totalRevenue ?? 0]);
    }
    styleHeader(ws);
    applyColumnFormat(ws, 3, VND_FORMAT);
    autoSizeColumns(ws);
  }

  if (data.productsByCategory) {
    const ws = wb.addWorksheet('SP theo danh mục');
    ws.addRow(['Danh mục', 'Số sản phẩm']);
    for (const c of data.productsByCategory as Array<{ category: string; count: number }>) {
      ws.addRow([c.category, c.count]);
    }
    styleHeader(ws);
    autoSizeColumns(ws);
  }

  if (data.productsByStatus) {
    const ws = wb.addWorksheet('SP theo trạng thái');
    ws.addRow(['Trạng thái', 'Số lượng']);
    for (const s of data.productsByStatus as Array<{ status: string; count: number }>) {
      ws.addRow([PRODUCT_STATUS_VI[s.status] ?? s.status, s.count]);
    }
    styleHeader(ws);
    autoSizeColumns(ws);
  }

  if (data.customers) {
    const ws = wb.addWorksheet('Khách hàng');
    ws.addRow(['Họ tên', 'Email', 'Số đơn', 'Tổng chi tiêu', 'Giá trị TB/đơn', 'Đơn gần nhất']);
    for (const c of data.customers as Array<{ firstName: string; lastName: string; email: string; orderCount: number; totalSpending: number; avgOrderValue: number; lastOrderDate: Date | null }>) {
      ws.addRow([
        `${c.firstName} ${c.lastName}`.trim(),
        c.email,
        c.orderCount,
        Math.round(c.totalSpending),
        Math.round(c.avgOrderValue),
        toDate(c.lastOrderDate),
      ]);
    }
    styleHeader(ws);
    [4, 5].forEach((col) => applyColumnFormat(ws, col, VND_FORMAT));
    applyColumnFormat(ws, 6, DATE_FORMAT);
    autoSizeColumns(ws);
  }

  if (data.inventory) {
    const ws = wb.addWorksheet('Tồn kho');
    ws.addRow(['Sản phẩm', 'SKU', 'Tồn kho', 'Giá bán', 'Giá vốn']);
    for (const i of data.inventory as Array<{ name: string; sku: string | null; stockQuantity: number; price: unknown; costPrice: unknown }>) {
      ws.addRow([i.name, i.sku ?? '', i.stockQuantity, Number(i.price), i.costPrice == null ? '' : Number(i.costPrice)]);
    }
    styleHeader(ws);
    [4, 5].forEach((col) => applyColumnFormat(ws, col, VND_FORMAT));
    autoSizeColumns(ws);
  }

  if (wb.worksheets.length === 0) {
    const ws = wb.addWorksheet('Báo cáo');
    ws.addRow(['Không có dữ liệu']);
  }

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer as ArrayBuffer);
};
