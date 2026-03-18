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
    prisma.category.create({ data: { name: 'Earrings', slug: 'earrings', displayOrder: 1 } }),
    prisma.category.create({ data: { name: 'Bracelets', slug: 'bracelets', displayOrder: 2 } }),
    prisma.category.create({ data: { name: 'Necklaces', slug: 'necklaces', displayOrder: 3 } }),
    prisma.category.create({ data: { name: 'Rings', slug: 'rings', displayOrder: 4 } }),
    prisma.category.create({ data: { name: 'Watches', slug: 'watches', displayOrder: 5 } }),
  ]);
  console.log('  Created', categories.length, 'categories');

  // ========================================
  // 3. Create Brands
  // ========================================

  const brands = await Promise.all([
    prisma.brand.create({ data: { name: 'Linea', slug: 'linea' } }),
    prisma.brand.create({ data: { name: 'Pandora', slug: 'pandora' } }),
    prisma.brand.create({ data: { name: 'Swarovski', slug: 'swarovski' } }),
  ]);
  console.log('  Created', brands.length, 'brands');

  // ========================================
  // 4. Create Products
  // ========================================
  // Product names match the mock data currently used in ProductCarousel.tsx
  // costPrice is set to 40% of selling price (for profit reporting)

  const productData = [
    { name: 'Pantheon', slug: 'pantheon', price: 2850, category: 0, brand: 0, featured: true },
    { name: 'Eclipse', slug: 'eclipse', price: 3200, category: 1, brand: 0, featured: true },
    { name: 'Halo', slug: 'halo', price: 1950, category: 0, brand: 0, featured: true },
    { name: 'Oblique', slug: 'oblique', price: 1650, category: 0, brand: 1, featured: false },
    { name: 'Lintel', slug: 'lintel', price: 2250, category: 0, brand: 1, featured: false },
    { name: 'Shadowline', slug: 'shadowline', price: 3950, category: 1, brand: 2, featured: true },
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
        brandId: brands[p.brand].id,
        status: ProductStatus.ACTIVE,
        isFeatured: p.featured,
        material: '18k Gold Plated Sterling Silver',
        color: 'Gold',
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
  console.log('  Created', productData.length, 'products');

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

  console.log('\nSeed complete!');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
