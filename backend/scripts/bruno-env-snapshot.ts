/**
 * Bruno env snapshot — query DB lấy real IDs/codes hiện có rồi:
 *  1. In ra console (debug)
 *  2. Ghi đè `bruno/environments/Local.bru` để các request Bruno chạy được ngay.
 *
 * Cách chạy:
 *   cd backend && npx tsx scripts/bruno-env-snapshot.ts
 *
 * Yêu cầu: DATABASE_URL trong `backend/.env` trỏ tới DB đang có dữ liệu.
 *
 * Lưu ý bảo mật: file Local.bru có chứa email/username test, không có password
 * (password phải set tay vì là biến `vars:secret`).
 */

import { PrismaClient } from '@prisma/client';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const prisma = new PrismaClient();
const ENV_FILE = resolve(import.meta.dirname, '../../bruno/environments/Local.bru');

type EnvVars = Record<string, string>;

async function collectIds(): Promise<EnvVars> {
  const vars: EnvVars = {
    BaseURL: 'http://localhost:3001/api',
  };

  // 1. User customer (chọn user có role CUSTOMER, isActive=true, đã verify email)
  const customer = await prisma.user.findFirst({
    where: { role: 'CUSTOMER', isActive: true, emailVerifiedAt: { not: null } },
    orderBy: { createdAt: 'desc' },
  });
  if (customer) {
    vars.testUsername = customer.username;
    vars.testEmail = customer.email;
    vars.customerId = customer.id;
  } else {
    vars.testUsername = 'CHANGE_ME';
    vars.testEmail = 'CHANGE_ME@example.com';
    vars.customerId = '';
  }
  // testPassword: phải đặt tay vì DB lưu hash. Comment hướng dẫn ở dưới.
  vars.testPassword = 'CHANGE_ME — set tay password đã biết của tài khoản testUsername';

  // 2. Admin user
  const admin = await prisma.user.findFirst({ where: { role: 'ADMIN', isActive: true } });
  if (admin) {
    vars.adminUsername = admin.username;
    vars.adminEmail = admin.email;
    vars.adminId = admin.id;
  }

  // 3. Staff user
  const staff = await prisma.user.findFirst({ where: { role: 'STAFF', isActive: true } });
  if (staff) {
    vars.staffUsername = staff.username;
    vars.staffEmail = staff.email;
    vars.staffId = staff.id;
  }

  // 4. Category active
  const category = await prisma.category.findFirst({ where: { isActive: true }, orderBy: { displayOrder: 'asc' } });
  if (category) {
    vars.categoryId = category.id;
    vars.categorySlug = category.slug;
  }

  // 5. Product active (chọn cái có ảnh + variants để demo phong phú)
  const product = await prisma.product.findFirst({
    where: { status: 'ACTIVE', category: { isActive: true } },
    orderBy: { createdAt: 'desc' },
  });
  if (product) {
    vars.productId = product.id;
    vars.productSlug = product.slug;
  }

  // 6. Variant
  const variant = await prisma.productVariant.findFirst({
    where: { product: { status: 'ACTIVE' } },
  });
  if (variant) {
    vars.variantId = variant.id;
  }

  // 7. Material + Size (gắn product)
  if (product) {
    const material = await prisma.material.findFirst({ where: { productId: product.id } });
    if (material) vars.materialId = material.id;
    const size = await prisma.size.findFirst({ where: { productId: product.id } });
    if (size) vars.sizeId = size.id;
  }

  // 8. Address của customer
  if (customer) {
    const addr = await prisma.userAddress.findFirst({ where: { userId: customer.id } });
    if (addr) vars.addressId = addr.id;
  }

  // 9. Order — PENDING (mới đặt) + DELIVERED (đã giao thành công)
  const orderPending = await prisma.order.findFirst({ where: { status: 'PENDING' }, orderBy: { createdAt: 'desc' } });
  if (orderPending) vars.orderId = orderPending.id;
  const orderDelivered = await prisma.order.findFirst({ where: { status: 'DELIVERED' }, orderBy: { createdAt: 'desc' } });
  if (orderDelivered) vars.completedOrderId = orderDelivered.id;

  // 10. Review
  const review = await prisma.review.findFirst({ orderBy: { createdAt: 'desc' } });
  if (review) vars.reviewId = review.id;

  // 11. Voucher (public)
  const voucherPublic = await prisma.voucher.findFirst({
    where: { isActive: true, isPublic: true, validTo: { gte: new Date() } },
  });
  if (voucherPublic) vars.voucherCode = voucherPublic.code;
  else {
    // Fallback: bất kỳ voucher active nào
    const anyVoucher = await prisma.voucher.findFirst({ where: { isActive: true } });
    if (anyVoucher) vars.voucherCode = anyVoucher.code;
  }

  // 12. Notification của customer
  if (customer) {
    const notif = await prisma.notification.findFirst({ where: { userId: customer.id }, orderBy: { createdAt: 'desc' } });
    if (notif) vars.notificationId = notif.id;
  }

  // 13. Banner
  const banner = await prisma.banner.findFirst({ where: { isActive: true } });
  if (banner) vars.bannerId = banner.id;

  // 14. Blog post (published)
  const blog = await prisma.blogPost.findFirst({ where: { status: 'PUBLISHED' }, orderBy: { publishedAt: 'desc' } });
  if (blog) {
    vars.blogPostId = blog.id;
    vars.blogSlug = blog.slug;
  }

  // 15. Supplier
  const supplier = await prisma.supplier.findFirst({ where: { isActive: true } });
  if (supplier) vars.supplierId = supplier.id;

  // 16. GRN
  const grn = await prisma.goodsReceiptNote.findFirst({ orderBy: { createdAt: 'desc' } });
  if (grn) vars.grnId = grn.id;

  // 17. Inventory transaction
  const invTx = await prisma.inventoryTransaction.findFirst({ orderBy: { createdAt: 'desc' } });
  if (invTx) vars.inventoryTransactionId = invTx.id;

  // 18. System setting
  vars.settingKey = 'shippingFee'; // fixed key, nếu chưa có thì PUT sẽ tạo

  // 19. Email template
  vars.emailTemplateSlug = 'order-confirmation';

  // 20. Tokens (placeholder — phải lấy bằng cách signin)
  vars.resetToken = 'CHANGE_ME_AFTER_FORGOT_PASSWORD';
  vars.verifyToken = 'CHANGE_ME_AFTER_SIGNUP';

  return vars;
}

function renderBruEnv(vars: EnvVars): string {
  // Order: bảo toàn thứ tự ổn định
  const order = [
    'BaseURL',
    'testUsername',
    'testPassword',
    'testEmail',
    'customerId',
    'adminUsername',
    'adminEmail',
    'adminId',
    'staffUsername',
    'staffEmail',
    'staffId',
    'categoryId',
    'categorySlug',
    'productId',
    'productSlug',
    'variantId',
    'materialId',
    'sizeId',
    'addressId',
    'orderId',
    'completedOrderId',
    'reviewId',
    'voucherCode',
    'notificationId',
    'bannerId',
    'blogPostId',
    'blogSlug',
    'supplierId',
    'grnId',
    'inventoryTransactionId',
    'emailTemplateSlug',
    'settingKey',
    'resetToken',
    'verifyToken',
  ];

  let out = 'vars {\n';
  for (const key of order) {
    const val = vars[key] ?? '';
    out += `  ${key}: ${val}\n`;
  }
  // Append any unexpected vars
  for (const k of Object.keys(vars)) {
    if (!order.includes(k)) out += `  ${k}: ${vars[k]}\n`;
  }
  out += '}\n\n';
  out += 'vars:secret [\n';
  out += '  accessToken,\n';
  out += '  customerToken,\n';
  out += '  staffToken,\n';
  out += '  adminToken\n';
  out += ']\n';
  return out;
}

async function main() {
  console.log('🔍 Querying DB...');
  const vars = await collectIds();
  console.log('\n📋 Resolved variables:');
  for (const [k, v] of Object.entries(vars)) {
    const display = v.length > 60 ? v.slice(0, 57) + '...' : v;
    console.log(`  ${k.padEnd(28)} = ${display}`);
  }

  const content = renderBruEnv(vars);
  // Backup current file first
  try {
    const current = await readFile(ENV_FILE, 'utf-8');
    await writeFile(ENV_FILE + '.bak', current, 'utf-8');
    console.log(`\n💾 Backup → ${ENV_FILE}.bak`);
  } catch {
    // file may not exist
  }
  await writeFile(ENV_FILE, content, 'utf-8');
  console.log(`✅ Wrote → ${ENV_FILE}`);
  console.log(`\n⚠️  Nhớ set tay biến testPassword trong Bruno trước khi chạy POST /auth/signin`);
}

main()
  .catch((err) => {
    console.error('❌ Failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
