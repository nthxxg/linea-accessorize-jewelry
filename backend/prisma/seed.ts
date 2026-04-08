/**
 * Database Seed Script
 *
 * Populates the database with initial data for development/testing:
 *   - 3 users (Admin, Staff, Customer) with different roles
 *   - 5 product categories matching the current frontend UI
 *   - 3 brands
 *   - 6+ products with images
 *   - 1 sample voucher (WELCOME10)
 *   - 1 supplier
 *
 * Run with: npm run prisma:seed
 *
 * FIX: This file was empty — populated with complete seed data
 */
import { PrismaClient, Role, ProductStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // ========================================
  // 1. Create Users (Admin, Staff, Customer)
  // ========================================
  // Passwords are hashed with bcrypt (10 salt rounds)
  // Default credentials for development only — change in production!

  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@linea.com',
      username: 'admin',
      passwordHash: adminPassword,
      firstName: 'Admin',
      lastName: 'Linea',
      role: Role.ADMIN,
      emailVerifiedAt: new Date(),
    },
  });
  console.log('  Created admin user:', admin.email);

  const staffPassword = await bcrypt.hash('staff123', 10);
  const staff = await prisma.user.create({
    data: {
      email: 'staff@linea.com',
      username: 'staff',
      passwordHash: staffPassword,
      firstName: 'Staff',
      lastName: 'A',
      role: Role.STAFF,
      emailVerifiedAt: new Date(),
    },
  });
  console.log('  Created staff user:', staff.email);

  const customerPassword = await bcrypt.hash('customer123', 10);
  const customer = await prisma.user.create({
    data: {
      email: 'customer@gmail.com',
      username: 'customer1',
      passwordHash: customerPassword,
      firstName: 'Nguyen',
      lastName: 'Van A',
      phone: '0901234567',
      role: Role.CUSTOMER,
      emailVerifiedAt: new Date(),
      // Create a default shipping address for the customer
      addresses: {
        create: {
          recipientName: 'Nguyen Van A',
          phone: '0901234567',
          province: 'Ho Chi Minh City',
          district: 'District 1',
          ward: 'Ben Nghe Ward',
          addressDetail: '123 Le Loi',
          isDefault: true,
        },
      },
    },
  });
  console.log('  Created customer user:', customer.email);

  // ========================================
  // 2. Create Categories
  // ========================================
  // These match the navigation categories in the current frontend UI

  const categories = await Promise.all([
    prisma.category.create({ data: { name: 'Bông Tai', slug: 'bong-tai', displayOrder: 1 } }),
    prisma.category.create({ data: { name: 'Vòng Tay', slug: 'vong-tay', displayOrder: 2 } }),
    prisma.category.create({ data: { name: 'Dây Chuyền', slug: 'day-chuyen', displayOrder: 3 } }),
    prisma.category.create({ data: { name: 'Nhẫn', slug: 'nhan', displayOrder: 4 } }),
  ]);
  console.log('  Created', categories.length, 'categories');

  // ========================================
  // 3. Create Products (with product-scoped materials & sizes)
  // ========================================
  // Product names match the mock data currently used in ProductCarousel.tsx
  // costPrice is set to 40% of selling price (for profit reporting)
  // Materials and sizes are now created per-product, not per-category

  const materialDefs = [
    { value: 'Yellow Gold', label: 'Vàng', colorHex: '#D4AF37', displayOrder: 1 },
    { value: 'White Gold', label: 'Vàng trắng', colorHex: '#E5E4E2', displayOrder: 2 },
    { value: 'Rose Gold', label: 'Vàng hồng', colorHex: '#B76E79', displayOrder: 3 },
  ];

  const productData = [
    { name: 'Pantheon', slug: 'pantheon', price: 2850, category: 0, featured: true },
    { name: 'Eclipse', slug: 'eclipse', price: 3200, category: 1, featured: true },
    { name: 'Halo', slug: 'halo', price: 1950, category: 0, featured: true },
    { name: 'Oblique', slug: 'oblique', price: 1650, category: 0, featured: false },
    { name: 'Lintel', slug: 'lintel', price: 2250, category: 0, featured: false },
    { name: 'Shadowline', slug: 'shadowline', price: 3950, category: 1, featured: true },
  ];

  for (const p of productData) {
    await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        description: `Beautiful ${p.name} from our exclusive collection. Crafted with premium materials for the modern woman.`,
        shortDescription: `Stunning ${p.name} piece`,
        price: p.price,
        costPrice: Math.round(p.price * 0.4),  // 40% of selling price
        stockQuantity: Math.floor(Math.random() * 50) + 10,
        categoryId: categories[p.category].id,
        status: ProductStatus.ACTIVE,
        isFeatured: p.featured,
        // Create materials for this specific product
        materials: {
          create: materialDefs,
        },
        // Create a primary image for each product
        images: {
          create: {
            url: `/images/${p.slug}.jpg`,
            altText: `${p.name} - Linea Accessorize`,
            isPrimary: true,
            displayOrder: 0,
          },
        },
      },
    });
  }
  console.log('  Created', productData.length, 'products (each with own materials)');

  // ========================================
  // 5. Create Sample Voucher
  // ========================================
  // A welcome voucher for new customers (10% off, min order 1000, max discount 500)

  await prisma.voucher.create({
    data: {
      code: 'WELCOME10',
      type: 'PERCENTAGE',
      value: 10,
      minOrderValue: 1000,
      maxDiscount: 500,
      usageLimit: 100,
      validFrom: new Date(),
      validTo: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // Valid for 90 days
    },
  });
  console.log('  Created voucher: WELCOME10');

  // ========================================
  // 6. Create Supplier
  // ========================================

  await prisma.supplier.create({
    data: {
      name: 'VN Jewelry Supply Co.',
      email: 'contact@vnjewelry.com',
      phone: '028-1234-5678',
      address: '456 Nguyen Hue, District 1, Ho Chi Minh City',
      contactPerson: 'Tran Thi B',
    },
  });
  console.log('  Created supplier: VN Jewelry Supply Co.');

  // ========================================
  // Seed Email Templates
  // ========================================
  const emailTemplates = [
    {
      name: 'Order Confirmation',
      slug: 'order-confirmation',
      triggerEvent: 'order_confirmation',
      subject: 'Your Linea order #{{orderNumber}} has been confirmed',
      body: `Dear {{customerName}},

Thank you for your order! We're delighted to confirm that your purchase has been successfully placed.

Order Details:
  Order Number: {{orderNumber}}
  Order Total: {{orderTotal}}

We'll begin preparing your items right away and will notify you once your order has shipped.

If you have any questions, please don't hesitate to contact us at {{supportEmail}}.

With warmth,
{{storeName}} Team`,
      isActive: true,
    },
    {
      name: 'Shipping Notification',
      slug: 'shipping-notification',
      triggerEvent: 'shipping_notification',
      subject: 'Your Linea order {{orderNumber}} is on its way',
      body: `Hi {{customerName}},

Great news! Your order {{orderNumber}} has been shipped and is now on its way to you.

Tracking Information:
  Tracking Number: {{trackingNumber}}

You can use your tracking number to monitor your shipment's progress.

Thank you for choosing {{storeName}}.

Warmly,
{{storeName}} Team`,
      isActive: true,
    },
    {
      name: 'Delivery Confirmed',
      slug: 'delivery-confirmed',
      triggerEvent: 'delivery_confirmed',
      subject: 'Your Linea order {{orderNumber}} has been delivered',
      body: `Dear {{customerName}},

Your order {{orderNumber}} has been successfully delivered! We hope you love your new jewelry.

If you have any concerns about your order, please contact us within 7 days at {{supportEmail}}.

We'd love to hear your thoughts — please consider leaving a review to help other customers.

Thank you for being a valued customer of {{storeName}}.

With love,
{{storeName}} Team`,
      isActive: true,
    },
    {
      name: 'Order Cancelled',
      slug: 'order-cancelled',
      triggerEvent: 'order_cancelled',
      subject: 'Your Linea order {{orderNumber}} has been cancelled',
      body: `Dear {{customerName}},

We're sorry to inform you that your order {{orderNumber}} has been cancelled.

If a payment was made, a full refund of {{orderTotal}} will be processed within 3–5 business days.

If you did not request this cancellation or have any questions, please contact us immediately at {{supportEmail}}.

We apologize for any inconvenience and hope to serve you again soon.

Sincerely,
{{storeName}} Team`,
      isActive: true,
    },
    {
      name: 'Password Reset',
      slug: 'password-reset',
      triggerEvent: 'password_reset',
      subject: 'Reset your Linea account password',
      body: `Hello {{customerName}},

We received a request to reset the password for your {{storeName}} account.

Click the link below to reset your password. This link will expire in 15 minutes.

{{resetUrl}}

If you did not request a password reset, please ignore this email.

Best regards,
{{storeName}} Security Team`,
      isActive: true,
    },
    {
      name: 'Welcome Email',
      slug: 'welcome',
      triggerEvent: 'welcome',
      subject: 'Welcome to Linea Jewelry',
      body: `Dear {{customerName}},

Welcome to {{storeName}}! We're thrilled to have you as part of our community.

As a new member, you'll enjoy:
  - Exclusive access to new collections
  - Early sale notifications
  - Personalized recommendations
  - Dedicated customer care at {{supportEmail}}

Start exploring our curated collection of premium women's jewelry.

Thank you for choosing {{storeName}}.

With joy,
{{storeName}} Team`,
      isActive: true,
    },
  ];

  for (const template of emailTemplates) {
    await prisma.emailTemplate.upsert({
      where: { slug: template.slug },
      update: {},
      create: template,
    });
  }
  console.log(`  Created ${emailTemplates.length} email templates`);

  console.log('\nSeed complete!');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
