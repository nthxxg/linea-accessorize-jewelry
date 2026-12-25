/**
 * API Type Definitions
 *
 * TypeScript interfaces that mirror the Prisma schema models.
 * Used by services, stores, and components for type safety.
 *
 * These are the "client-side" versions of Prisma models —
 * they represent what the API returns (serialized JSON).
 *
 * Note: Prisma uses Decimal for prices; the API serializes them as numbers.
 *       Prisma uses DateTime; the API serializes them as ISO strings.
 */

// ─── Enums (matching Prisma schema) ─────────────────────────

export type Role = 'CUSTOMER' | 'STAFF' | 'ADMIN';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PACKAGING'
  | 'SHIPPING'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURN_REQUESTED'
  | 'RETURNED';

export type PaymentMethod = 'COD' | 'VNPAY' | 'BANK_TRANSFER';
export type PaymentStatus = 'PENDING' | 'PAID' | 'REFUND_PENDING' | 'FAILED' | 'REFUNDED';
export type ProductStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'ACTIVE' | 'INACTIVE' | 'DELETED';
export type VoucherType = 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING';

// ─── User & Auth ────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  avatarId?: string | null;
  role: Role;
  isActive: boolean;
  emailVerifiedAt?: string | null;
  createdAt: string;
}

export interface UserAddress {
  id: string;
  recipientName: string;
  phone: string;
  province: string;
  provinceCode?: number | null;
  district: string;
  districtCode?: number | null;
  ward: string;
  wardCode?: number | null;
  addressDetail: string;
  isDefault: boolean;
}

// ─── Material & Size ────────────────────────────────────────

export interface Material {
  id: string;
  productId: string;
  product?: Product;
  value: string;
  label: string;
  colorHex: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Size {
  id: string;
  productId: string;
  product?: Product;
  value: string;
  unit: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
  setUser: (user: User | null) => void;
}
export interface UserState {
  updateAvatarUrl: (formData: FormData) => Promise<void>;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

// ─── Product ────────────────────────────────────────────────

export interface ProductImage {
  id: string;
  url: string;
  publicId?: string | null;
  altText?: string | null;
  isPrimary: boolean;
  displayOrder: number;
  materialId?: string | null;
}

export interface ProductVariantAttribute {
  name: string;
  value: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  barcode?: string | null;
  price: number;
  discountPrice?: number | null;
  costPrice?: number | null;
  stockQuantity: number;
  weight?: number | null;
  isActive: boolean;
  attributes: ProductVariantAttribute[];
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  shortDescription?: string | null;
  price: number;
  discountPrice?: number | null;
  costPrice?: number | null;
  stockQuantity: number;
  minStockLevel: number;
  sku?: string | null;
  barcode?: string | null;
  weight?: number | null;
  status: ProductStatus;
  isFeatured: boolean;
  hasVariants: boolean;
  metaTitle?: string | null;
  metaDescription?: string | null;
  categoryId: string;
  createdAt: string;
  updatedAt: string;
  // Relations (populated when included)
  category?: Category;
  materials?: Material[];
  sizes?: Size[];
  images?: ProductImage[];
  reviews?: Review[];
  variants?: ProductVariant[];
}

/** Lightweight product for listing pages (API returns less data) */
export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  discountPrice?: number | null;
  stockQuantity: number;
  isFeatured: boolean;
  status: ProductStatus;
  category: { id: string; name: string; slug: string };
  images: { url: string; altText?: string | null; isPrimary: boolean; materialId?: string | null; displayOrder?: number }[];
  /** Lightweight active materials for swatch rendering on listing cards */
  materials?: {
    id: string;
    value: string;
    label: string;
    colorHex: string | null;
    displayOrder: number;
  }[];
  averageRating?: number;
  totalReviews?: number;
  hasVariants: boolean;
  sku?: string | null;
  costPrice?: number | null;
}

// ─── Category ───────────────────────────────────────────────

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  displayOrder: number;
  isActive: boolean;
  children?: Category[];
}

// ─── Cart (Client-side only — persisted in Zustand) ─────────

export interface CartItem {
  productId: string;
  variantId?: string | null;
  name: string;
  slug: string;
  sku?: string | null;
  price: number;
  discountPrice?: number | null;
  image: string;
  category: string;
  quantity: number;
  maxStock: number;
  variantAttributes?: Record<string, string> | null;
}

// ─── Order ──────────────────────────────────────────────────

export interface OrderItem {
  id: string;
  productId: string;
  variantId?: string | null;
  productName: string;
  productSlug?: string | null;
  productImage?: string;
  variantAttributes?: string | null; // JSON string: {"Size":"7","Material":"Rose Gold"}
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface OrderStatusHistoryItem {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  createdAt: string;
  changedByUser?: {
    id: string;
    firstName: string | null;
    lastName: string | null;
  } | null;
}

export interface Order {
  id: string;
  orderCode: string;
  totalAmount: number;
  discountAmount: number;
  shippingFee: number;
  finalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  shippingWard: string;
  shippingDistrict: string;
  shippingProvince: string;
  trackingNumber?: string | null;
  deliveredAt?: string | null;
  returnExpiresAt?: string | null;
  notes?: string | null;
  internalNotes?: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  statusHistory?: OrderStatusHistoryItem[];
}

// ─── VNPay Payment Gateway ──────────────────────────────────

export interface VNPayCreateUrlPayload {
  orderId: string;
  bankCode?: string;
  language?: 'vn' | 'en';
}

export interface VNPayCreateUrlResponse {
  paymentUrl: string;
}

export interface VNPayVerifyReturnResponse {
  isValidSignature: boolean;
  orderId: string | null;
  orderCode: string | null;
  paymentStatus: PaymentStatus | null;
  orderStatus: OrderStatus | null;
  vnpResponseCode: string | null;
  amount: number | null;
  message: string;
}

// ─── Return Request ─────────────────────────────────────────

export type ReturnStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'REFUND_PROCESSING'
  | 'COMPLETED';

export type RefundMethod = 'ORIGINAL' | 'STORE_CREDIT' | 'BANK_TRANSFER';

export interface ReturnRequestOrderSummary {
  id?: string;
  orderCode: string;
  totalAmount?: number;
  finalAmount?: number;
  recipientName?: string;
  recipientPhone?: string;
  deliveredAt?: string | null;
  status?: OrderStatus;
  items?: Array<{ productName: string; quantity: number; price?: number; unitPrice?: number }>;
}

export interface ReturnRequestUser {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
}

export interface ReturnStatusHistoryItem {
  id: string;
  fromStatus: ReturnStatus | null;
  toStatus: ReturnStatus;
  note: string | null;
  createdAt: string;
  changedByUser?: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
  } | null;
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  userId: string;
  reason: string;
  evidence: string[];
  status: ReturnStatus;
  adminNotes?: string | null;
  refundAmount?: number | null;
  maxRefund?: number; // Only returned by the detail endpoint
  refundMethod?: RefundMethod | string | null;
  processedBy?: string | null;
  processedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  order?: ReturnRequestOrderSummary;
  user?: ReturnRequestUser;
  statusHistory?: ReturnStatusHistoryItem[];
}

export interface CreateOrderPayload {
  items: { productId: string; quantity: number; variantId?: string }[];
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  shippingDistrict: string;
  shippingWard: string;
  shippingProvince: string;
  paymentMethod: PaymentMethod;
  shippingFee?: number;
  voucherCode?: string;
  notes?: string;
  guestEmail?: string;
}

// ─── Review ─────────────────────────────────────────────────

export interface Review {
  id: string;
  rating: number;
  comment?: string | null;
  images: string[];
  isVerifiedPurchase: boolean;
  createdAt: string;
  user: { firstName: string; lastName: string; avatarUrl?: string | null };
}

// ─── Voucher ────────────────────────────────────────────────

export interface Voucher {
  id: string;
  code: string;
  type: VoucherType;
  value: number;
  minOrderValue?: number | null;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  validFrom: string;
  validTo: string;
  isActive: boolean;
  isPublic: boolean;
}

// ─── API Response Wrappers ──────────────────────────────────

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
