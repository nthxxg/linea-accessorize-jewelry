import prisma from '../config/database.js';
import { Prisma } from '@prisma/client';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';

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
      where: { status: 'DELIVERED', createdAt: { gte: currentMonthStart } },
      _sum: { totalAmount: true },
    }),
    prisma.order.aggregate({
      where: { status: 'DELIVERED', createdAt: { gte: previousMonthStart, lte: previousMonthEnd } },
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
      DATE("createdAt")::text AS date,
      COALESCE(SUM("totalAmount"), 0)::float AS revenue
    FROM orders
    WHERE "createdAt" >= ${startDate}
      AND "createdAt" <= ${endDate}
      AND status = 'DELIVERED'
    GROUP BY DATE("createdAt")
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

// Revenue for a given [start, end] window, one row per calendar day.
// Days with no DELIVERED orders are returned as revenue 0 so the chart can render a continuous line.
const revenueForRange = async (start: Date, end: Date) => {
  const rows = await prisma.$queryRaw<Array<{ date: string; revenue: number; orderCount: number }>>`
    SELECT
      DATE("createdAt")::text AS date,
      COALESCE(SUM("totalAmount"), 0)::float AS revenue,
      COUNT(id)::int AS "orderCount"
    FROM orders
    WHERE "createdAt" >= ${start}
      AND "createdAt" <= ${end}
      AND status = 'DELIVERED'
    GROUP BY DATE("createdAt")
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
      AND o."createdAt" >= ${startDate}
      AND o."createdAt" <= ${endDate}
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
  const result = await prisma.orderItem.groupBy({
    by: ['productId'],
    _sum: { quantity: true, totalPrice: true },
    orderBy: { _sum: { quantity: 'desc' } },
    take: limit,
  });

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
      totalQuantity: r._sum.quantity ?? 0,
      totalRevenue: Number(r._sum.totalPrice ?? 0),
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
    lines.push('Product,Total Sold,Total Revenue');
    for (const p of data.topSelling as Array<{ productName: string; totalQuantity: number; totalRevenue: number }>) {
      lines.push(`"${p.productName ?? 'Unknown'}",${p.totalQuantity ?? 0},${p.totalRevenue ?? 0}`);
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

// ─── XLSX Export ────────────────────────────────────────────────────────────

const formatDay = (d: Date | string | null): string => {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  return date.toISOString().split('T')[0];
};

const styleHeader = (ws: ExcelJS.Worksheet) => {
  const row = ws.getRow(1);
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF9CBCC9' } };
  row.alignment = { vertical: 'middle', horizontal: 'left' };
  row.height = 20;
};

const autoSizeColumns = (ws: ExcelJS.Worksheet) => {
  ws.columns.forEach((col) => {
    let maxLen = 10;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const len = String(cell.value ?? '').length;
      if (len > maxLen) maxLen = Math.min(len, 50);
    });
    col.width = maxLen + 2;
  });
};

export const exportToXlsx = async (data: Record<string, unknown>): Promise<Buffer> => {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Linea Jewelry';
  wb.created = new Date();

  if (data.revenue) {
    const ws = wb.addWorksheet('Doanh thu');
    ws.addRow(['Năm', 'Tháng', 'Doanh thu (VND)']);
    for (const r of data.revenue as Array<{ year: number; month: number; total: number }>) {
      ws.addRow([r.year, r.month, r.total]);
    }
    styleHeader(ws);
    autoSizeColumns(ws);
  }

  if (data.orders) {
    const ws = wb.addWorksheet('Đơn hàng');
    ws.addRow(['Mã đơn', 'Khách hàng', 'Tổng tiền (VND)', 'Trạng thái', 'Ngày tạo']);
    for (const o of data.orders as Array<{ orderCode: string; recipientName: string; totalAmount: unknown; status: string; createdAt: Date }>) {
      ws.addRow([o.orderCode, o.recipientName, Number(o.totalAmount), o.status, formatDay(o.createdAt)]);
    }
    styleHeader(ws);
    autoSizeColumns(ws);
  }

  if (data.topSelling) {
    const ws = wb.addWorksheet('Sản phẩm bán chạy');
    ws.addRow(['Sản phẩm', 'Số lượng bán', 'Doanh thu (VND)']);
    for (const p of data.topSelling as Array<{ productName: string; totalQuantity: number; totalRevenue: number }>) {
      ws.addRow([p.productName ?? 'Không xác định', p.totalQuantity ?? 0, p.totalRevenue ?? 0]);
    }
    styleHeader(ws);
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
      ws.addRow([s.status, s.count]);
    }
    styleHeader(ws);
    autoSizeColumns(ws);
  }

  if (data.customers) {
    const ws = wb.addWorksheet('Khách hàng');
    ws.addRow(['Họ tên', 'Email', 'Số đơn', 'Tổng chi tiêu (VND)', 'Giá trị TB/đơn (VND)', 'Đơn gần nhất']);
    for (const c of data.customers as Array<{ firstName: string; lastName: string; email: string; orderCount: number; totalSpending: number; avgOrderValue: number; lastOrderDate: Date | null }>) {
      ws.addRow([
        `${c.firstName} ${c.lastName}`.trim(),
        c.email,
        c.orderCount,
        Math.round(c.totalSpending),
        Math.round(c.avgOrderValue),
        c.lastOrderDate ? formatDay(c.lastOrderDate) : '',
      ]);
    }
    styleHeader(ws);
    autoSizeColumns(ws);
  }

  if (data.inventory) {
    const ws = wb.addWorksheet('Tồn kho');
    ws.addRow(['Sản phẩm', 'SKU', 'Tồn kho', 'Giá bán (VND)', 'Giá vốn (VND)']);
    for (const i of data.inventory as Array<{ name: string; sku: string | null; stockQuantity: number; price: unknown; costPrice: unknown }>) {
      ws.addRow([i.name, i.sku ?? '', i.stockQuantity, Number(i.price), i.costPrice == null ? '' : Number(i.costPrice)]);
    }
    styleHeader(ws);
    autoSizeColumns(ws);
  }

  if (wb.worksheets.length === 0) {
    const ws = wb.addWorksheet('Báo cáo');
    ws.addRow(['Không có dữ liệu']);
  }

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer as ArrayBuffer);
};

// ─── PDF Export ─────────────────────────────────────────────────────────────

const drawTable = (
  doc: PDFKit.PDFDocument,
  title: string,
  headers: string[],
  rows: Array<Array<string | number>>,
  colWidths: number[],
) => {
  doc.moveDown(0.5);
  doc.fontSize(13).fillColor('#000').text(title, { underline: true });
  doc.moveDown(0.3);

  const startX = doc.x;
  let y = doc.y;

  doc.fontSize(10).fillColor('#fff');
  // header background
  const rowHeight = 18;
  doc.rect(startX, y, colWidths.reduce((a, b) => a + b, 0), rowHeight).fill('#9CBCC9');
  doc.fillColor('#fff');
  let x = startX;
  headers.forEach((h, i) => {
    doc.text(h, x + 4, y + 4, { width: colWidths[i] - 8, ellipsis: true });
    x += colWidths[i];
  });
  y += rowHeight;

  doc.fillColor('#000').fontSize(9);
  for (const row of rows) {
    if (y > doc.page.height - 60) {
      doc.addPage();
      y = doc.y;
    }
    x = startX;
    row.forEach((cell, i) => {
      doc.text(String(cell ?? ''), x + 4, y + 4, { width: colWidths[i] - 8, ellipsis: true });
      x += colWidths[i];
    });
    y += rowHeight;
  }
  doc.y = y + 10;
  doc.x = startX;
};

export const exportToPdf = async (data: Record<string, unknown>): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 40 });
      const chunks: Buffer[] = [];
      doc.on('data', (c) => chunks.push(c as Buffer));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(18).fillColor('#000').text('LINEA JEWELRY — Báo cáo', { align: 'center' });
      doc.fontSize(9).fillColor('#666').text(`Ngày xuất: ${new Date().toISOString().split('T')[0]}`, { align: 'center' });
      doc.moveDown(1);
      doc.fillColor('#000');

      if (data.revenue) {
        drawTable(
          doc,
          'Doanh thu theo tháng',
          ['Năm', 'Tháng', 'Doanh thu (VND)'],
          (data.revenue as Array<{ year: number; month: number; total: number }>).map((r) => [
            r.year,
            r.month,
            Math.round(r.total).toLocaleString('vi-VN'),
          ]),
          [80, 80, 150],
        );
      }

      if (data.orders) {
        drawTable(
          doc,
          'Đơn hàng',
          ['Mã đơn', 'Khách', 'Tổng (VND)', 'Trạng thái', 'Ngày'],
          (data.orders as Array<{ orderCode: string; recipientName: string; totalAmount: unknown; status: string; createdAt: Date }>)
            .slice(0, 200)
            .map((o) => [
              o.orderCode,
              o.recipientName,
              Number(o.totalAmount).toLocaleString('vi-VN'),
              o.status,
              formatDay(o.createdAt),
            ]),
          [95, 110, 90, 90, 80],
        );
      }

      if (data.topSelling) {
        drawTable(
          doc,
          'Top sản phẩm bán chạy',
          ['Sản phẩm', 'SL bán', 'Doanh thu (VND)'],
          (data.topSelling as Array<{ productName: string; totalQuantity: number; totalRevenue: number }>).map((p) => [
            p.productName,
            p.totalQuantity,
            Math.round(p.totalRevenue).toLocaleString('vi-VN'),
          ]),
          [250, 80, 130],
        );
      }

      if (data.customers) {
        drawTable(
          doc,
          'Khách hàng',
          ['Họ tên', 'Email', 'Số đơn', 'Tổng chi tiêu', 'Đơn gần nhất'],
          (data.customers as Array<{ firstName: string; lastName: string; email: string; orderCount: number; totalSpending: number; lastOrderDate: Date | null }>)
            .slice(0, 200)
            .map((c) => [
              `${c.firstName} ${c.lastName}`.trim(),
              c.email,
              c.orderCount,
              Math.round(c.totalSpending).toLocaleString('vi-VN'),
              c.lastOrderDate ? formatDay(c.lastOrderDate) : '',
            ]),
          [110, 150, 55, 110, 80],
        );
      }

      if (data.inventory) {
        drawTable(
          doc,
          'Tồn kho',
          ['Sản phẩm', 'SKU', 'Tồn', 'Giá bán'],
          (data.inventory as Array<{ name: string; sku: string | null; stockQuantity: number; price: unknown }>)
            .slice(0, 200)
            .map((i) => [
              i.name,
              i.sku ?? '',
              i.stockQuantity,
              Number(i.price).toLocaleString('vi-VN'),
            ]),
          [220, 100, 80, 100],
        );
      }

      if (!data.revenue && !data.orders && !data.topSelling && !data.customers && !data.inventory) {
        doc.fontSize(12).text('Không có dữ liệu để xuất.');
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};
