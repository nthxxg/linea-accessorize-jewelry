# 📋 Full Project Analysis

## Current Status Overview

### ✅ What's Already Working

| Component | Status | Details |
|---|---|---|
| Project config | ✅ Complete | Vite + TypeScript + Tailwind + Shadcn UI correctly set up |
| Shadcn UI | ✅ Full | 45+ components installed (Button, Dialog, Table, Form, Toast, Sidebar...) |
| Theme system | ✅ Good | Light/Dark mode, CSS variables, custom Linea color palette |
| Routing | ✅ Basic | React Router v6 with public routes |
| Header/Navigation | ✅ Beautiful | Mega menu, mobile menu, search overlay, shopping bag slide-out |
| Home page | ✅ Has UI | Hero, ProductCarousel, Editorial sections |
| Category page | ✅ Has UI | ProductGrid, FilterSortBar, Pagination |
| Product Detail | ✅ Has UI | ImageGallery, ProductInfo, Description, Related products |
| Checkout | ✅ Has UI | Full form: customer details, shipping, payment, order summary |
| Auth forms | ✅ Has UI + Validation | SignIn, SignUp, ResetPassword with React Hook Form + Zod |
| About pages | ✅ Done | OurStory, Sustainability, SizeGuide, CustomerCare, StoreLocator |
| Dependencies | ✅ Full | TanStack Query, React Hook Form, Zod, Recharts, date-fns, lucide-react |

---

### 🔴 What's MISSING or Needs Fixing

| Component | Status | Issue |
|---|---|---|
| Backend | ❌ Not created | Express project not yet created |
| Database | ❌ Not created | No PostgreSQL + Prisma |
| API integration | ❌ Not created | All data is hardcoded inside components |
| Global state | ❌ Not created | No Zustand/Redux — cart state lives locally in Navigation.tsx |
| Auth logic | ❌ Not created | Form exists but onSubmit is empty, no JWT, no protected routes |
| Services/API layer | ❌ Not created | No Axios instance, no API service files |
| Types/Interfaces | ❌ Not created | Product interface duplicated in ProductGrid.tsx and ProductCarousel.tsx |
| Admin panel | ❌ Completely missing | No layout, pages, or routes for admin |
| Account pages | ❌ Missing | No profile, order history, addresses, wishlist |
| Cart page | ❌ Missing | Cart is only a slide-out in Navigation, no /cart page |
| Search page | ❌ Missing | Search overlay exists but no /search page with results |
| Review system | 🟡 Mock | ReviewProduct.tsx exists but everything is static |

---

### 🟡 Issues That Need Refactoring

**1. Mock data scattered across components:**
- `ProductCarousel.tsx`: 6 hardcoded products
- `ProductGrid.tsx`: 24 hardcoded products
- `Navigation.tsx`: 3 hardcoded cart items
- `Checkout.tsx`: 2 hardcoded cart items
- `ProductInfo.tsx`: Hardcoded product info

**2. Fragmented cart state:**
- `Navigation.tsx` has its own `cartItems` state
- `Checkout.tsx` has its own `cartItems` state
- No shared data between the two components → Zustand store needed

**3. Missing Layout pattern:**
- Each page renders its own `<Header />` and `<Footer />` → should use a Layout component with `<Outlet />`

---

## 🗺️ Detailed Phase 1 Plan

Phase 1 is divided into 4 sequential sub-stages:

```
Phase 1A: Backend Project Setup .............. (Half day)
Phase 1B: Prisma Schema + Database ........... (1-2 days)
Phase 1C: Frontend Restructure (It may be done in the final steps after everything else is completed, as I use Loveable's LLM to render the UI to save tokens, and Loveable requires the frontend to be located at the root and not wrapped by any folder. ) ............... (1 day)
Phase 1D: FE ↔ BE Connection (verify) ........ (Half day)
```

---

## PHASE 1A: Backend Project Setup

**Goal:** Create an Express + TypeScript project from scratch, configured to the right standard.

### Step 1: Create Folder Structure

```
Location: /Users/mista/src/linea-accessorize-jewelry-server/
(Kept separate from the frontend project)

Create manually:
  mkdir linea-accessorize-jewelry-server
  cd linea-accessorize-jewelry-server
  npm init -y
```

### Step 2: Install Dependencies

**Production:**
```bash
npm install express cors helmet morgan dotenv
npm install @prisma/client bcryptjs jsonwebtoken zod
npm install multer cloudinary          # (image upload)
npm install cookie-parser              # (refresh token)
```

**Dev:**
```bash
npm install -D typescript ts-node-dev @types/node
npm install -D @types/express @types/cors @types/morgan
npm install -D @types/bcryptjs @types/jsonwebtoken
npm install -D @types/multer @types/cookie-parser
npm install -D prisma
```

### Step 3: Configure TypeScript

Create `tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### Step 4: Configure Scripts (package.json)

```json
"scripts": {
  "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
  "build": "tsc",
  "start": "node dist/index.js",
  "prisma:generate": "prisma generate",
  "prisma:migrate": "prisma migrate dev",
  "prisma:studio": "prisma studio",
  "prisma:seed": "ts-node-dev prisma/seed.ts"
}
```

### Step 5: Create .env

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/linea_jewelry"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_REFRESH_SECRET="your-refresh-secret-key"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"
PORT=3001
CORS_ORIGIN="http://localhost:8080"
NODE_ENV="development"
```

### Step 6: Create Backend Folder Structure

```
server/
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── index.ts              ← Entry point: start server
│   ├── app.ts                ← Express app config
│   ├── config/
│   │   ├── env.ts            ← Validate env variables
│   │   ├── database.ts       ← Prisma client singleton
│   │   └── cors.ts           ← CORS config
│   ├── middleware/
│   │   ├── auth.ts           ← verifyToken middleware
│   │   ├── authorize.ts      ← role check middleware
│   │   ├── validate.ts       ← Zod validation middleware
│   │   └── errorHandler.ts   ← Global error handler
│   ├── modules/
│   │   └── (empty, will be added in Phase 2+)
│   ├── utils/
│   │   ├── jwt.ts            ← generateToken, verifyToken
│   │   ├── hash.ts           ← hashPassword, comparePassword
│   │   ├── pagination.ts     ← Helper for paginated responses
│   │   └── ApiError.ts       ← Custom error class
│   └── types/
│       ├── express.d.ts      ← Extend Express Request (add user)
│       └── common.ts         ← Shared types
├── .env
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

### Step 7: Write Base Files

**File: `src/index.ts`**
```typescript
import app from './app';
import { env } from './config/env';

const PORT = env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📦 Environment: ${env.NODE_ENV}`);
});
```

**File: `src/app.ts`**
```typescript
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { corsOptions } from './config/cors';
import { errorHandler } from './middleware/errorHandler';

const app = express();

// Middleware
app.use(helmet());
app.use(cors(corsOptions));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes will be added in Phase 2
// app.use('/api/auth', authRoutes);
// app.use('/api/products', productRoutes);
// ...

// Error handler (must be last)
app.use(errorHandler);

export default app;
```

**File: `src/config/database.ts`**
```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development'
    ? ['query', 'error', 'warn']
    : ['error'],
});

export default prisma;
```

**File: `src/config/env.ts`**
```typescript
import dotenv from 'dotenv';
dotenv.config();

export const env = {
  PORT: parseInt(process.env.PORT || '3001'),
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL!,
  JWT_SECRET: process.env.JWT_SECRET!,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET!,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:8080',
};
```

**File: `src/middleware/errorHandler.ts`**
```typescript
import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
};
```

**File: `src/utils/ApiError.ts`**
```typescript
export class ApiError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'ApiError';
  }

  static badRequest(msg: string) { return new ApiError(400, msg); }
  static unauthorized(msg = 'Unauthorized') { return new ApiError(401, msg); }
  static forbidden(msg = 'Forbidden') { return new ApiError(403, msg); }
  static notFound(msg = 'Not found') { return new ApiError(404, msg); }
}
```

---

## PHASE 1B: Prisma Schema + Database

**Goal:** Design the full database schema, run migrations, seed data.

### Step 1: Initialize Prisma

```bash
cd linea-accessorize-jewelry-server
npx prisma init
```

### Step 2: Install PostgreSQL

**Option A (Recommended for learning): Use free cloud**
- Neon (neon.tech) — Free tier, 1-minute setup
- Or Supabase (supabase.com) — Free tier

**Option B: Install locally**
```bash
# Docker:
docker run --name linea-pg -e POSTGRES_PASSWORD=password \
           -e POSTGRES_DB=linea_jewelry -p 5432:5432 -d postgres
# Or install PostgreSQL directly
```

### Step 3: Write Prisma Schema

**File: `prisma/schema.prisma`** — this is the most important file:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ==================== ENUMS ====================

enum Role {
  CUSTOMER
  STAFF
  ADMIN
}

enum OrderStatus {
  PENDING           // Waiting for confirmation
  CONFIRMED         // Confirmed
  PACKAGING         // Being packaged
  SHIPPING          // Out for delivery
  DELIVERED         // Successfully delivered
  CANCELLED         // Cancelled
  RETURN_REQUESTED  // Return requested
  RETURNED          // Returned
}

enum PaymentMethod {
  COD
  VNPAY
  BANK_TRANSFER
}

enum PaymentStatus {
  PENDING
  PAID
  FAILED
  REFUNDED
}

enum ProductStatus {
  DRAFT
  PENDING_APPROVAL
  ACTIVE
  INACTIVE
  DELETED
}

enum VoucherType {
  PERCENTAGE
  FIXED_AMOUNT
  FREE_SHIPPING
}

enum InventoryType {
  IMPORT        // Stock import
  EXPORT        // Stock export
  ADJUSTMENT    // Inventory adjustment
  ORDER_DEDUCT  // Deduct stock for order
  RETURN_ADD    // Restock due to return
}

// ==================== MODELS ====================

// --- Group 1: Foundation ---

model Category {
  id           String     @id @default(cuid())
  name         String
  slug         String     @unique
  description  String?
  imageUrl     String?
  parentId     String?
  parent       Category?  @relation("CategoryTree", fields: [parentId], references: [id])
  children     Category[] @relation("CategoryTree")
  displayOrder Int        @default(0)
  isActive     Boolean    @default(true)
  products     Product[]
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt

  @@map("categories")
}

model Brand {
  id          String    @id @default(cuid())
  name        String
  slug        String    @unique
  logoUrl     String?
  description String?
  isActive    Boolean   @default(true)
  products    Product[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  @@map("brands")
}

model Supplier {
  id                    String                 @id @default(cuid())
  name                  String
  taxCode               String?
  address               String?
  phone                 String?
  email                 String?
  contactPerson         String?
  paymentTerms          String?
  isActive              Boolean                @default(true)
  inventoryTransactions InventoryTransaction[]
  createdAt             DateTime               @default(now())
  updatedAt             DateTime               @updatedAt

  @@map("suppliers")
}

// --- Group 2: User & Auth ---

model User {
  id                    String                 @id @default(cuid())
  email                 String                 @unique
  username              String                 @unique
  passwordHash          String
  firstName             String
  lastName              String
  phone                 String?
  avatarUrl             String?
  role                  Role                   @default(CUSTOMER)
  isActive              Boolean                @default(true)
  // Relations
  addresses             UserAddress[]
  refreshTokens         RefreshToken[]
  orders                Order[]
  reviews               Review[]
  wishlistItems         WishlistItem[]
  cartItems             CartItem[]
  inventoryTransactions InventoryTransaction[] @relation("StaffTransactions")
  orderStatusHistories  OrderStatusHistory[]
  auditLogs             AuditLog[]
  createdAt             DateTime               @default(now())
  updatedAt             DateTime               @updatedAt

  @@map("users")
}

model UserAddress {
  id             String   @id @default(cuid())
  userId         String
  user           User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  recipientName  String
  phone          String
  province       String   // Province/City
  district       String   // District
  ward           String   // Ward/Commune
  addressDetail  String   // House number, street name
  isDefault      Boolean  @default(false)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  @@map("user_addresses")
}

model RefreshToken {
  id        String   @id @default(cuid())
  token     String   @unique
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  createdAt DateTime @default(now())

  @@map("refresh_tokens")
}

// --- Group 3: Product ---

model Product {
  id                    String                 @id @default(cuid())
  name                  String
  slug                  String                 @unique
  description           String?
  shortDescription      String?
  categoryId            String
  category              Category               @relation(fields: [categoryId], references: [id])
  brandId               String?
  brand                 Brand?                 @relation(fields: [brandId], references: [id])
  price                 Decimal                @db.Decimal(12, 2)
  discountPrice         Decimal?               @db.Decimal(12, 2)
  costPrice             Decimal?               @db.Decimal(12, 2)  // Import price
  sku                   String?                @unique
  barcode               String?
  stockQuantity         Int                    @default(0)
  minStockLevel         Int                    @default(5)          // Alert threshold
  weight                Decimal?               @db.Decimal(8, 2)    // grams
  color                 String?
  material              String?
  status                ProductStatus          @default(DRAFT)
  isFeatured            Boolean                @default(false)
  // Relations
  images                ProductImage[]
  orderItems            OrderItem[]
  reviews               Review[]
  wishlistItems         WishlistItem[]
  cartItems             CartItem[]
  inventoryTransactions InventoryTransaction[]
  createdAt             DateTime               @default(now())
  updatedAt             DateTime               @updatedAt

  @@index([categoryId])
  @@index([brandId])
  @@index([status])
  @@index([price])
  @@map("products")
}

model ProductImage {
  id           String   @id @default(cuid())
  productId    String
  product      Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  url          String
  altText      String?
  isPrimary    Boolean  @default(false)
  displayOrder Int      @default(0)
  createdAt    DateTime @default(now())

  @@map("product_images")
}

// --- Group 4: Cart ---

model CartItem {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  productId String
  product   Product  @relation(fields: [productId], references: [id])
  quantity  Int      @default(1)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([userId, productId])
  @@map("cart_items")
}

// --- Group 5: Order & Payment ---

model Voucher {
  id                String      @id @default(cuid())
  code              String      @unique
  type              VoucherType
  value             Decimal     @db.Decimal(12, 2)  // % or fixed amount
  minOrderValue     Decimal?    @db.Decimal(12, 2)
  maxDiscount       Decimal?    @db.Decimal(12, 2)  // Max discount (for %)
  usageLimit        Int?        // Total usage count
  usageLimitPerUser Int?        // Count per customer
  usedCount         Int         @default(0)
  validFrom         DateTime
  validTo           DateTime
  isActive          Boolean     @default(true)
  orders            Order[]
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt

  @@map("vouchers")
}

model Order {
  id               String               @id @default(cuid())
  orderCode        String               @unique  // e.g., ORD-20260222-001
  userId           String
  user             User                 @relation(fields: [userId], references: [id])
  // Pricing
  subtotal         Decimal              @db.Decimal(12, 2)
  discountAmount   Decimal              @default(0) @db.Decimal(12, 2)
  shippingFee      Decimal              @default(0) @db.Decimal(12, 2)
  totalAmount      Decimal              @db.Decimal(12, 2)
  // Voucher
  voucherId        String?
  voucher          Voucher?             @relation(fields: [voucherId], references: [id])
  // Shipping info (snapshot at time of order)
  recipientName    String
  recipientPhone   String
  shippingProvince String
  shippingDistrict String
  shippingWard     String
  shippingAddress  String
  // Status
  status           OrderStatus          @default(PENDING)
  notes            String?              // Customer notes
  internalNotes    String?              // Internal notes
  trackingNumber   String?
  // Relations
  items            OrderItem[]
  payment          Payment?
  statusHistory    OrderStatusHistory[]
  createdAt        DateTime             @default(now())
  updatedAt        DateTime             @updatedAt

  @@index([userId])
  @@index([status])
  @@index([createdAt])
  @@map("orders")
}

model OrderItem {
  id           String   @id @default(cuid())
  orderId      String
  order        Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productId    String
  product      Product  @relation(fields: [productId], references: [id])
  // Snapshot at time of purchase
  productName  String
  productImage String?
  quantity     Int
  unitPrice    Decimal  @db.Decimal(12, 2)
  totalPrice   Decimal  @db.Decimal(12, 2)
  createdAt    DateTime @default(now())

  @@map("order_items")
}

model Payment {
  id            String        @id @default(cuid())
  orderId       String        @unique
  order         Order         @relation(fields: [orderId], references: [id])
  method        PaymentMethod
  status        PaymentStatus @default(PENDING)
  amount        Decimal       @db.Decimal(12, 2)
  transactionId String?       // VNPAY transaction ID
  paidAt        DateTime?
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt

  @@map("payments")
}

model OrderStatusHistory {
  id            String       @id @default(cuid())
  orderId       String
  order         Order        @relation(fields: [orderId], references: [id], onDelete: Cascade)
  fromStatus    OrderStatus?
  toStatus      OrderStatus
  note          String?
  changedBy     String?
  changedByUser User?        @relation(fields: [changedBy], references: [id])
  createdAt     DateTime     @default(now())

  @@map("order_status_history")
}

// --- Group 6: Review & Wishlist ---

model Review {
  id                 String   @id @default(cuid())
  productId          String
  product            Product  @relation(fields: [productId], references: [id])
  userId             String
  user               User     @relation(fields: [userId], references: [id])
  rating             Int      // 1-5
  comment            String?
  images             String[] // URL array
  isVerifiedPurchase Boolean  @default(false)
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt

  @@unique([productId, userId])  // 1 user 1 review per product
  @@map("reviews")
}

model WishlistItem {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  productId String
  product   Product  @relation(fields: [productId], references: [id])
  createdAt DateTime @default(now())

  @@unique([userId, productId])
  @@map("wishlist_items")
}

// --- Group 7: Inventory ---

model InventoryTransaction {
  id        String        @id @default(cuid())
  productId String
  product   Product       @relation(fields: [productId], references: [id])
  type      InventoryType
  quantity  Int           // Positive = import, Negative = export
  costPrice Decimal?      @db.Decimal(12, 2)
  reason    String?
  supplierId String?
  supplier  Supplier?     @relation(fields: [supplierId], references: [id])
  staffId   String?
  staff     User?         @relation("StaffTransactions", fields: [staffId], references: [id])
  createdAt DateTime      @default(now())

  @@index([productId])
  @@index([type])
  @@map("inventory_transactions")
}

// --- Group 8: System ---

model Banner {
  id           String    @id @default(cuid())
  title        String?
  imageUrl     String
  linkUrl      String?
  displayOrder Int       @default(0)
  isActive     Boolean   @default(true)
  startDate    DateTime?
  endDate      DateTime?
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  @@map("banners")
}

model SystemSetting {
  id    String @id @default(cuid())
  key   String @unique
  value String

  @@map("system_settings")
}

model AuditLog {
  id        String   @id @default(cuid())
  userId    String?
  user      User?    @relation(fields: [userId], references: [id])
  action    String   // e.g., "CREATE_PRODUCT", "CONFIRM_ORDER"
  entity    String   // e.g., "Product", "Order"
  entityId  String?
  details   String?  // JSON string
  ipAddress String?
  createdAt DateTime @default(now())

  @@index([userId])
  @@index([entity])
  @@index([createdAt])
  @@map("audit_logs")
}
```

### Step 4: Run Migration

```bash
npx prisma migrate dev --name init
npx prisma generate
```

### Step 5: Write Seed Data

**File: `prisma/seed.ts`** — outline only, fill in specific data as needed:

```typescript
import { PrismaClient, Role, ProductStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // 1. Create Admin
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@linea.com',
      username: 'admin',
      passwordHash: adminPassword,
      firstName: 'Admin',
      lastName: 'Linea',
      role: Role.ADMIN,
    },
  });

  // 2. Create Staff
  const staffPassword = await bcrypt.hash('staff123', 10);
  const staff = await prisma.user.create({
    data: {
      email: 'staff@linea.com',
      username: 'staff',
      passwordHash: staffPassword,
      firstName: 'Staff',
      lastName: 'A',
      role: Role.STAFF,
    },
  });

  // 3. Create Customer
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

  // 4. Create Categories (matching current UI)
  const categories = await Promise.all([
    prisma.category.create({ data: { name: 'Earrings', slug: 'earrings', displayOrder: 1 } }),
    prisma.category.create({ data: { name: 'Bracelets', slug: 'bracelets', displayOrder: 2 } }),
    prisma.category.create({ data: { name: 'Necklaces', slug: 'necklaces', displayOrder: 3 } }),
    prisma.category.create({ data: { name: 'Rings', slug: 'rings', displayOrder: 4 } }),
    prisma.category.create({ data: { name: 'Watches', slug: 'watches', displayOrder: 5 } }),
  ]);

  // 5. Create Brands
  const brands = await Promise.all([
    prisma.brand.create({ data: { name: 'Linea', slug: 'linea' } }),
    prisma.brand.create({ data: { name: 'Pandora', slug: 'pandora' } }),
    prisma.brand.create({ data: { name: 'Swarovski', slug: 'swarovski' } }),
  ]);

  // 6. Create Products (matching current mock data)
  const products = [
    { name: 'Pantheon', slug: 'pantheon', price: 2850, category: 0, brand: 0, featured: true },
    { name: 'Eclipse', slug: 'eclipse', price: 3200, category: 1, brand: 0, featured: true },
    { name: 'Halo', slug: 'halo', price: 1950, category: 0, brand: 0, featured: true },
    { name: 'Oblique', slug: 'oblique', price: 1650, category: 0, brand: 1, featured: false },
    { name: 'Lintel', slug: 'lintel', price: 2250, category: 0, brand: 1, featured: false },
    { name: 'Shadowline', slug: 'shadowline', price: 3950, category: 1, brand: 2, featured: true },
    // Add 20+ more products...
  ];

  for (const p of products) {
    await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        description: `Beautiful ${p.name} from our exclusive collection.`,
        price: p.price,
        costPrice: p.price * 0.4,  // 40% cost
        stockQuantity: Math.floor(Math.random() * 50) + 10,
        categoryId: categories[p.category].id,
        brandId: brands[p.brand].id,
        status: ProductStatus.ACTIVE,
        isFeatured: p.featured,
        material: '18k Gold Plated Sterling Silver',
        color: 'Gold',
        images: {
          create: {
            url: `/images/${p.slug}.jpg`,
            isPrimary: true,
            displayOrder: 0,
          },
        },
      },
    });
  }

  // 7. Create sample voucher
  await prisma.voucher.create({
    data: {
      code: 'WELCOME10',
      type: 'PERCENTAGE',
      value: 10,
      minOrderValue: 1000,
      maxDiscount: 500,
      usageLimit: 100,
      validFrom: new Date(),
      validTo: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
    },
  });

  // 8. Create Supplier
  await prisma.supplier.create({
    data: {
      name: 'VN Jewelry Supply Co.',
      email: 'contact@vnjewelry.com',
      phone: '028-1234-5678',
      address: '456 Nguyen Hue, District 1, Ho Chi Minh City',
      contactPerson: 'Tran Thi B',
    },
  });

  console.log('✅ Seed complete!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

### Step 6: Run Seed

```bash
npx ts-node-dev prisma/seed.ts
```

### Step 7: Verify with Prisma Studio

```bash
npx prisma studio
```
Open browser, check all tables have been created and contain data.

---

## PHASE 1C: Frontend Restructure

**Goal:** Add necessary infrastructure to the existing FE project to be ready for API connection.

### Step 1: Install Additional Frontend Dependencies

```bash
cd linea-accessorize-jewelry
npm install axios zustand
```

### Step 2: Create New Files/Folders (DO NOT MODIFY existing files)

Add to `src/`:

```
src/
├── types/                    ← NEW
│   ├── product.ts
│   ├── user.ts
│   ├── order.ts
│   ├── cart.ts
│   └── api.ts
├── services/                 ← NEW
│   └── api.ts                ← Axios instance
├── stores/                   ← NEW
│   ├── authStore.ts
│   └── cartStore.ts
├── layouts/                  ← NEW
│   ├── StorefrontLayout.tsx
│   └── AdminLayout.tsx
```

**File: `src/types/product.ts`**
```typescript
export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  price: number;
  discountPrice?: number;
  stockQuantity: number;
  color?: string;
  material?: string;
  isFeatured: boolean;
  status: string;
  category: { id: string; name: string; slug: string };
  brand?: { id: string; name: string; slug: string };
  images: ProductImage[];
  averageRating?: number;
  reviewCount?: number;
  createdAt: string;
}

export interface ProductImage {
  id: string;
  url: string;
  altText?: string;
  isPrimary: boolean;
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  sort?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  color?: string;
  material?: string;
  search?: string;
  featured?: boolean;
}
```

**File: `src/types/user.ts`**
```typescript
export interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  phone?: string;
  avatarUrl?: string;
  role: 'CUSTOMER' | 'STAFF' | 'ADMIN';
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}
```

**File: `src/types/api.ts`**
```typescript
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
```

**File: `src/services/api.ts`**
```typescript
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// Request interceptor — attach access token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor — handle 401, refresh token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const { data } = await axios.post(`${API_BASE_URL}/auth/refresh-token`, {
          refreshToken,
        });

        localStorage.setItem('accessToken', data.data.accessToken);
        localStorage.setItem('refreshToken', data.data.refreshToken);

        originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`;
        return api(originalRequest);
      } catch {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/signin';
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
```

**File: `src/stores/authStore.ts`**
```typescript
import { create } from 'zustand';
import type { User } from '@/types/user';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  setUser: (user: User | null) => void;
  login: (user: User, accessToken: string, refreshToken: string) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  setUser: (user) => set({ user, isAuthenticated: !!user }),

  login: (user, accessToken, refreshToken) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    set({ user, isAuthenticated: true });
  },

  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    set({ user: null, isAuthenticated: false });
  },

  setLoading: (isLoading) => set({ isLoading }),
}));
```

**File: `src/stores/cartStore.ts`**
```typescript
import { create } from 'zustand';

interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  category: string;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;

  addItem: (item: Omit<CartItem, 'id'>) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  setItems: (items: CartItem[]) => void;
  toggleCart: () => void;
  openCart: () => void;
  closeCart: () => void;

  // Computed
  totalItems: () => number;
  subtotal: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  isOpen: false,

  addItem: (item) => set((state) => {
    const existing = state.items.find(i => i.productId === item.productId);
    if (existing) {
      return {
        items: state.items.map(i =>
          i.productId === item.productId
            ? { ...i, quantity: i.quantity + item.quantity }
            : i
        ),
      };
    }
    return { items: [...state.items, { ...item, id: crypto.randomUUID() }] };
  }),

  removeItem: (productId) => set((state) => ({
    items: state.items.filter(i => i.productId !== productId),
  })),

  updateQuantity: (productId, quantity) => set((state) => ({
    items: quantity <= 0
      ? state.items.filter(i => i.productId !== productId)
      : state.items.map(i =>
          i.productId === productId ? { ...i, quantity } : i
        ),
  })),

  clearCart: () => set({ items: [] }),
  setItems: (items) => set({ items }),
  toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),

  totalItems: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
  subtotal: () => get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),
}));
```

### Step 3: Add Frontend Environment Variable

Create file: `linea-accessorize-jewelry/.env`

```env
VITE_API_URL=http://localhost:3001/api
```

---

## PHASE 1D: Verify FE ↔ BE Connection

### Step 1: Start Backend

```bash
cd linea-accessorize-jewelry-server
npm run dev
```
Verify: `http://localhost:3001/api/health` returns `{"status":"ok"}`

### Step 2: Start Frontend

```bash
cd linea-accessorize-jewelry
npm run dev
```
Verify: `http://localhost:8080` still works normally (all mock data still displays).

### Step 3: Test CORS

Open browser console on the frontend, run:
```javascript
fetch('http://localhost:3001/api/health')
  .then(r => r.json())
  .then(console.log)
```
Should see `{"status":"ok"}` — no CORS error.

### Step 4: Verify Prisma Studio

```bash
npx prisma studio
```
Check all tables are correctly created and seed data is complete.

---

## ✅ Phase 1 Completion Checklist

**BACKEND:**
- [ ] Express server running on port 3001
- [ ] `/api/health` returns response
- [ ] Prisma schema has all 18 models
- [ ] Migration ran successfully
- [ ] Seed data: 3 users, 5 categories, 3 brands, 6+ products, 1 voucher
- [ ] Prisma Studio opens and shows data

**FRONTEND:**
- [ ] Axios instance created (`src/services/api.ts`)
- [ ] Auth store created (`src/stores/authStore.ts`)
- [ ] Cart store created (`src/stores/cartStore.ts`)
- [ ] Full types (product, user, order, api)
- [ ] `.env` with `VITE_API_URL`
- [ ] Current website STILL RUNS normally (nothing broken)

**CONNECTION:**
- [ ] Frontend can call `/api/health` without CORS error
- [ ] Both terminals running in parallel: BE (3001) + FE (8080)

> **Important:** Phase 1 does NOT modify any existing files in the frontend. Only ADD new files. Existing components with mock data continue to work normally. Replacing mock data with API calls will be done gradually in Phase 2+.
