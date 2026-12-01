/**
 * Admin Service
 *
 * Centralized API calls for all admin operations.
 * Groups endpoints by domain: reports, products, orders, users, categories,
 * inventory, vouchers, settings, banners, suppliers, audit logs.
 */
import apiClient from './apiClient';
import type {
  Product,
  ProductListItem,
  Category,
  Order,
  OrderStatus,
  User,
  Voucher,
  Material,
  Size,
  PaginatedResponse,
  ApiSuccessResponse,
  ReturnRequest,
} from '@/types/api.types';

export type { ReturnRequest } from '@/types/api.types';

// ─── Report Types ───────────────────────────────────────────

export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  revenueGrowth?: number;
  orderGrowth?: number;
}

export interface RevenueDataPoint {
  date: string;
  revenue: number;
}

export interface OrdersByStatus {
  status: string;
  count: number;
}

export interface TopSellingProduct {
  productId: string;
  productName: string;
  totalQuantity: number;
  totalRevenue: number;
  imageUrl?: string;
}

export interface RevenueSeriesPoint {
  date: string;
  revenue: number;
  orderCount: number;
}

export interface RevenueComparisonResponse {
  current: RevenueSeriesPoint[];
  previous?: RevenueSeriesPoint[];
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

export interface RevenueByCategoryItem {
  categoryId: string;
  category: string;
  revenue: number;
  orderCount: number;
}

export interface CustomerAnalyticsItem {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  orderCount: number;
  totalSpending: number;
  avgOrderValue: number;
  lastOrderDate: string | null;
}

// ─── Admin Product Types ────────────────────────────────────

export interface AdminProductParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  status?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface ProductImageInput {
  url: string;
  publicId?: string;
  altText?: string;
  isPrimary?: boolean;
  displayOrder?: number;
  /** Optional link to a Material — when set, swatch click on storefront swaps to this image. */
  materialId?: string | null;
}

export interface ProductImageUploadResult {
  url: string;
  publicId: string;
}

export interface MaterialInput {
  value: string;
  label: string;
  colorHex?: string | null;
  displayOrder?: number;
}

export interface SizeInput {
  value: string;
  unit?: string;
  displayOrder?: number;
}

export interface CreateProductPayload {
  name: string;
  slug?: string;
  description?: string;
  shortDescription?: string;
  price: number;
  discountPrice?: number;
  costPrice?: number;
  stockQuantity?: number;
  minStockLevel?: number;
  sku?: string;
  barcode?: string;
  weight?: number;
  status?: string;
  isFeatured?: boolean;
  hasVariants?: boolean;
  metaTitle?: string;
  metaDescription?: string;
  categoryId: string;
  images?: ProductImageInput[];
  materials?: MaterialInput[];
  sizes?: SizeInput[];
}

export type UpdateProductPayload = Partial<CreateProductPayload>;

// ─── Admin Order Types ──────────────────────────────────────

export interface AdminOrderParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  userId?: string;
}

// ─── Admin User Types ───────────────────────────────────────

export interface AdminUserParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  isActive?: boolean;
}

export interface UserAnalyticsRecentOrder {
  id: string;
  orderCode: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
}

export interface UserAnalytics {
  type: 'customer' | 'staff';
  totalOrders: number;
  totalSpending: number;
  averageOrderValue: number;
  lastOrderDate: string | null;
  reviewCount: number;
  recentOrders: UserAnalyticsRecentOrder[];
}

// ─── Inventory Types ────────────────────────────────────────

export interface InventoryItem {
  id: string;
  productId: string;
  variantId?: string | null;
  productName: string;
  sku: string;
  stockQuantity: number;
  minStockLevel: number;
  costPrice?: number | null;
  hasVariants: boolean;
  imageUrl?: string | null;
  variantInfo?: string | null;
}

export interface InventoryTransactionPayload {
  productId: string;
  variantId?: string;
  type: 'IMPORT' | 'EXPORT' | 'ADJUSTMENT';
  quantity: number;
  reason?: string;
}

export interface InventoryStats {
  totalSKU: number;
  inStock: number;
  lowStock: number;
  outOfStock: number;
  totalValue: number;
}

// ─── GRN Types ─────────────────────────────────────────────

export interface GrnItemInput {
  productId: string;
  variantId?: string;
  quantity: number;
  unitCost: number;
}

export interface CreateGrnPayload {
  supplierId: string;
  receiptDate: string;
  referenceNumber?: string;
  notes?: string;
  items: GrnItemInput[];
}

export interface GrnListItem {
  id: string;
  grnCode: string;
  supplierId: string;
  supplier: { id: string; name: string };
  staff: { id: string; firstName: string; lastName: string };
  status: 'DRAFT' | 'CONFIRMED' | 'REJECTED';
  receiptDate: string;
  referenceNumber?: string;
  totalCost: number;
  _count: { items: number };
  confirmedAt?: string;
  confirmedBy?: { id: string; firstName: string; lastName: string } | null;
  rejectedAt?: string;
  rejectedBy?: { id: string; firstName: string; lastName: string } | null;
  rejectedReason?: string;
  createdAt: string;
}

export interface GrnDetail extends Omit<GrnListItem, '_count'> {
  notes?: string;
  items: {
    id: string;
    productId: string;
    product: { id: string; name: string; sku?: string };
    variantId?: string;
    variant?: { id: string; sku: string };
    quantity: number;
    receivedQuantity?: number | null;
    unitCost: number;
  }[];
}

export interface ConfirmGrnReceivedItem {
  itemId: string;
  receivedQuantity: number;
}

export interface ConfirmGrnPayload {
  receivedItems: ConfirmGrnReceivedItem[];
}

export interface UpdateGrnPayload {
  supplierId?: string;
  receiptDate?: string;
  referenceNumber?: string;
  notes?: string;
  items?: GrnItemInput[];
}

export interface BulkImportResult {
  grn: GrnDetail;
  imported: number;
  errors: string[];
  total: number;
}

// ─── Banner Types ───────────────────────────────────────────

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  linkUrl?: string;
  displayOrder: number;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
}

// ─── System Setting Types ───────────────────────────────────

export interface SystemSetting {
  key: string;
  value: string;
  description?: string;
}

// ─── Supplier Types ─────────────────────────────────────────

export interface Supplier {
  id: string;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  taxCode?: string;
  paymentTerms?: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateSupplierPayload {
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  taxCode?: string;
  paymentTerms?: string;
  isActive?: boolean;
}

// ─── Audit Log Types ────────────────────────────────────────

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  entity: string;
  entityId?: string;
  details?: string;
  createdAt: string;
}

// ─── VNPay Log Types ────────────────────────────────────────

export type VNPayLogAction =
  | 'MARKED_PAID'
  | 'DUPLICATE'
  | 'AMOUNT_MISMATCH'
  | 'INVALID_SIGNATURE'
  | 'ORDER_NOT_FOUND'
  | 'PAYMENT_FAILED'
  | 'PAID_AFTER_CANCEL'
  | 'DISPLAY_ONLY';

export type VNPayLogEndpoint = 'IPN' | 'RETURN';

export interface VNPayLog {
  id: string;
  paymentId: string | null;
  vnpTxnRef: string;
  vnpTransactionNo: string | null;
  vnpResponseCode: string | null;
  vnpAmount: string | null;
  rawQuery: unknown;
  signatureValid: boolean;
  endpoint: VNPayLogEndpoint;
  action: VNPayLogAction;
  rspCode: string | null;
  rspMessage: string | null;
  createdAt: string;
  paymentStatus: string | null;
  orderId: string | null;
  orderCode: string | null;
  customerName: string | null;
  customerEmail: string | null;
}

export interface VNPayLogParams {
  page?: number;
  limit?: number;
  action?: VNPayLogAction | '';
  endpoint?: VNPayLogEndpoint | '';
  search?: string;
}

// ─── Email Template Types ────────────────────────────────────

export interface EmailTemplate {
  id: string;
  name: string;
  slug: string;
  triggerEvent: string;
  subject: string;
  body: string;
  isActive: boolean;
  updatedAt: string;
  createdAt: string;
}

// ─── Helpers ─────────────────────────────────────────────────

function buildProductFormData(
  payload: CreateProductPayload | UpdateProductPayload,
  imageFiles?: File[],
): FormData {
  const fd = new FormData();
  const { images, materials, sizes, ...scalar } = payload as CreateProductPayload;

  for (const [key, value] of Object.entries(scalar)) {
    if (value === undefined || value === null) continue;
    fd.append(key, String(value));
  }

  // Materials and sizes as JSON strings
  if (materials && materials.length > 0) {
    fd.append('materials', JSON.stringify(materials));
  }
  if (sizes && sizes.length > 0) {
    fd.append('sizes', JSON.stringify(sizes));
  }

  // Existing images (URLs already in Cloudinary) go as a JSON string.
  // Empty array is meaningful: signals "user cleared all images". Only skip
  // when the caller didn't supply the field at all.
  if (images !== undefined) {
    fd.append('existingImages', JSON.stringify(images));
  }

  // New file uploads
  if (imageFiles) {
    for (const file of imageFiles) {
      fd.append('images', file);
    }
  }

  return fd;
}

// ═══════════════════════════════════════════════════════════════
// Admin Service
// ═══════════════════════════════════════════════════════════════

export const adminService = {
  // ─── Reports ────────────────────────────────────────────────

  async getDashboard(): Promise<DashboardStats> {
    const { data } = await apiClient.get<ApiSuccessResponse<DashboardStats>>('/reports/dashboard');
    return data.data;
  },

  async getRevenue(range?: string): Promise<RevenueDataPoint[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<RevenueDataPoint[]>>('/reports/revenue', {
      params: range ? { range } : undefined,
    });
    return data.data;
  },

  async getOrdersByStatus(): Promise<OrdersByStatus[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<OrdersByStatus[]>>('/reports/orders-by-status');
    return data.data;
  },

  async getTopSelling(limit = 10): Promise<TopSellingProduct[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<TopSellingProduct[]>>('/reports/top-selling', {
      params: { limit },
    });
    return data.data;
  },

  async getProductsByStatus(): Promise<{ status: string; count: number }[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<{ status: string; count: number }[]>>(
      '/reports/products-by-status',
    );
    return data.data;
  },

  async getProductsByCategory(): Promise<{ category: string; count: number }[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<{ category: string; count: number }[]>>(
      '/reports/products-by-category',
    );
    return data.data;
  },

  async getRevenueComparison(params: {
    dateFrom?: string;
    dateTo?: string;
    compare?: boolean;
  }): Promise<RevenueComparisonResponse> {
    const { data } = await apiClient.get<ApiSuccessResponse<RevenueComparisonResponse>>(
      '/reports/revenue-comparison',
      { params },
    );
    return data.data;
  },

  async getRevenueByCategory(params?: {
    dateFrom?: string;
    dateTo?: string;
  }): Promise<RevenueByCategoryItem[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<RevenueByCategoryItem[]>>(
      '/reports/revenue-by-category',
      { params },
    );
    return data.data;
  },

  async getCustomerAnalytics(limit = 20): Promise<CustomerAnalyticsItem[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<CustomerAnalyticsItem[]>>(
      '/reports/customer-analytics',
      { params: { limit } },
    );
    return data.data;
  },

  // ─── Products (Admin) ──────────────────────────────────────

  async getAdminProducts(params?: AdminProductParams): Promise<PaginatedResponse<ProductListItem>> {
    const { data } = await apiClient.get<PaginatedResponse<ProductListItem>>('/products/admin', {
      params,
    });
    return data;
  },

  async getAdminProduct(id: string): Promise<Product> {
    const { data } = await apiClient.get<ApiSuccessResponse<Product>>(`/products/${id}`);
    return data.data;
  },

  async createProduct(payload: CreateProductPayload, imageFiles?: File[]): Promise<Product> {
    const formData = buildProductFormData(payload, imageFiles);
    const { data } = await apiClient.post<ApiSuccessResponse<Product>>('/products', formData);
    return data.data;
  },

  async updateProduct(id: string, payload: UpdateProductPayload, imageFiles?: File[]): Promise<Product> {
    const formData = buildProductFormData(payload, imageFiles);
    const { data } = await apiClient.put<ApiSuccessResponse<Product>>(`/products/${id}`, formData);
    return data.data;
  },

  async deleteProduct(id: string): Promise<void> {
    await apiClient.delete(`/products/${id}`);
  },

  async uploadProductImage(file: File): Promise<ProductImageUploadResult> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post<ApiSuccessResponse<ProductImageUploadResult>>(
      '/products/images/upload',
      formData,
    );
    return data.data;
  },

  async deleteProductImage(publicId: string): Promise<void> {
    await apiClient.delete('/products/images', { data: { publicId } });
  },

  async bulkUpdateStatus(productIds: string[], status: string): Promise<{ count: number }> {
    const { data } = await apiClient.patch<ApiSuccessResponse<{ count: number }>>(
      '/products/bulk-status',
      { productIds, status },
    );
    return data.data;
  },

  // ─── Variants (Admin) ──────────────────────────────────────

  async getProductVariants(productId: string): Promise<import('@/types/api.types').ProductVariant[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<import('@/types/api.types').ProductVariant[]>>(
      `/products/${productId}/variants/admin`,
    );
    return data.data;
  },

  async updateVariant(
    productId: string,
    variantId: string,
    payload: Record<string, unknown>,
  ): Promise<import('@/types/api.types').ProductVariant> {
    const { data } = await apiClient.put<ApiSuccessResponse<import('@/types/api.types').ProductVariant>>(
      `/products/${productId}/variants/${variantId}`,
      payload,
    );
    return data.data;
  },

  async deleteVariant(productId: string, variantId: string): Promise<void> {
    await apiClient.delete(`/products/${productId}/variants/${variantId}`);
  },

  async bulkDeleteVariants(productId: string, variantIds: string[]): Promise<void> {
    await apiClient.delete(`/products/${productId}/variants/bulk`, { data: { variantIds } });
  },

  async generateVariants(
    productId: string,
    axes: Record<string, string[]>,
    basePrice?: number,
    baseSku?: string,
  ): Promise<import('@/types/api.types').ProductVariant[]> {
    const { data } = await apiClient.post<ApiSuccessResponse<import('@/types/api.types').ProductVariant[]>>(
      `/products/${productId}/variants/generate`,
      { axes, basePrice, baseSku },
    );
    return data.data;
  },

  // ─── Orders (Admin) ────────────────────────────────────────

  async getAdminOrders(params?: AdminOrderParams): Promise<PaginatedResponse<Order>> {
    const { data } = await apiClient.get<PaginatedResponse<Order>>('/orders', { params });
    return data;
  },

  async getAdminOrder(id: string): Promise<Order> {
    const { data } = await apiClient.get<ApiSuccessResponse<Order>>(`/orders/${id}`);
    return data.data;
  },

  async updateOrderStatus(id: string, status: OrderStatus, staffNote?: string): Promise<Order> {
    const { data } = await apiClient.put<ApiSuccessResponse<Order>>(`/orders/${id}/status`, {
      status,
      note: staffNote,
    });
    return data.data;
  },

  async cancelOrder(id: string, reason?: string): Promise<Order> {
    const { data } = await apiClient.put<ApiSuccessResponse<Order>>(
      `/orders/${id}/cancel`,
      reason ? { reason } : {},
    );
    return data.data;
  },

  async confirmRefund(orderId: string): Promise<{ id: string; status: string; refundedAt: string | null }> {
    const { data } = await apiClient.put<ApiSuccessResponse<{ id: string; status: string; refundedAt: string | null }>>(
      `/payments/${orderId}/confirm-refund`,
    );
    return data.data;
  },

  // ─── Categories (Admin) ────────────────────────────────────

  async createCategory(payload: Partial<Category>): Promise<Category> {
    const { data } = await apiClient.post<ApiSuccessResponse<Category>>('/categories', payload);
    return data.data;
  },

  async updateCategory(id: string, payload: Partial<Category>): Promise<Category> {
    const { data } = await apiClient.put<ApiSuccessResponse<Category>>(`/categories/${id}`, payload);
    return data.data;
  },

  async deleteCategory(id: string): Promise<void> {
    await apiClient.delete(`/categories/${id}`);
  },

  // ─── Users (Admin) ─────────────────────────────────────────

  async getUsers(params?: AdminUserParams): Promise<PaginatedResponse<User>> {
    const { data } = await apiClient.get<PaginatedResponse<User>>('/users', { params });
    return data;
  },

  async getUser(id: string): Promise<User> {
    const { data } = await apiClient.get<ApiSuccessResponse<User>>(`/users/${id}`);
    return data.data;
  },

  async createUser(payload: {
    email: string;
    username: string;
    password: string;
    firstName: string;
    lastName: string;
    role?: string;
  }): Promise<User> {
    const { data } = await apiClient.post<ApiSuccessResponse<User>>('/users', payload);
    return data.data;
  },

  async updateUser(id: string, payload: Partial<User>): Promise<User> {
    const { data } = await apiClient.put<ApiSuccessResponse<User>>(`/users/${id}`, payload);
    return data.data;
  },

  async deleteUser(id: string): Promise<void> {
    await apiClient.delete(`/users/${id}`);
  },

  async getUserAnalytics(id: string): Promise<UserAnalytics> {
    const { data } = await apiClient.get<ApiSuccessResponse<UserAnalytics>>(`/users/${id}/analytics`);
    return data.data;
  },

  // ─── Inventory ─────────────────────────────────────────────

  async getInventory(params?: { page?: number; limit?: number; search?: string; status?: string; stockLevel?: 'low' | 'out' | 'in'; categoryId?: string }): Promise<PaginatedResponse<InventoryItem>> {
    const { data } = await apiClient.get<PaginatedResponse<InventoryItem>>('/inventory', { params });
    return data;
  },

  async getLowStock(): Promise<InventoryItem[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<InventoryItem[]>>('/inventory/low-stock');
    return data.data;
  },

  async getInventoryStats(): Promise<InventoryStats> {
    const { data } = await apiClient.get<ApiSuccessResponse<InventoryStats>>('/inventory/stats');
    return data.data;
  },

  async createInventoryTransaction(payload: InventoryTransactionPayload): Promise<void> {
    await apiClient.post('/inventory', payload);
  },

  // ─── GRN (Goods Receipt Notes) ─────────────────────────────

  async getGrns(params?: { page?: number; limit?: number; search?: string; status?: string }): Promise<PaginatedResponse<GrnListItem>> {
    const { data } = await apiClient.get<PaginatedResponse<GrnListItem>>('/grn', { params });
    return data;
  },

  async getGrnDetail(id: string): Promise<GrnDetail> {
    const { data } = await apiClient.get<ApiSuccessResponse<GrnDetail>>(`/grn/${id}`);
    return data.data;
  },

  async createGrn(payload: CreateGrnPayload): Promise<GrnDetail> {
    const { data } = await apiClient.post<ApiSuccessResponse<GrnDetail>>('/grn', payload);
    return data.data;
  },

  async confirmGrn(id: string, payload: ConfirmGrnPayload): Promise<GrnDetail> {
    const { data } = await apiClient.put<ApiSuccessResponse<GrnDetail>>(
      `/grn/${id}/confirm`,
      payload,
    );
    return data.data;
  },

  async rejectGrn(id: string, reason: string): Promise<GrnDetail> {
    const { data } = await apiClient.put<ApiSuccessResponse<GrnDetail>>(`/grn/${id}/reject`, { reason });
    return data.data;
  },

  async updateGrn(id: string, payload: UpdateGrnPayload): Promise<GrnDetail> {
    const { data } = await apiClient.put<ApiSuccessResponse<GrnDetail>>(`/grn/${id}`, payload);
    return data.data;
  },

  async deleteGrn(id: string): Promise<void> {
    await apiClient.delete(`/grn/${id}`);
  },

  async bulkImport(supplierId: string, rows: { sku: string; quantity: number; costPrice?: number }[]): Promise<BulkImportResult> {
    const { data } = await apiClient.post<ApiSuccessResponse<BulkImportResult>>('/grn/bulk-import', { supplierId, rows });
    return data.data;
  },

  // ─── Vouchers ──────────────────────────────────────────────

  async getVouchers(params?: { page?: number; limit?: number }): Promise<PaginatedResponse<Voucher>> {
    const { data } = await apiClient.get<PaginatedResponse<Voucher>>('/vouchers', { params });
    return data;
  },

  async getVoucher(id: string): Promise<Voucher> {
    const { data } = await apiClient.get<ApiSuccessResponse<Voucher>>(`/vouchers/${id}`);
    return data.data;
  },

  async createVoucher(payload: Partial<Voucher>): Promise<Voucher> {
    const { data } = await apiClient.post<ApiSuccessResponse<Voucher>>('/vouchers', payload);
    return data.data;
  },

  async updateVoucher(id: string, payload: Partial<Voucher>): Promise<Voucher> {
    const { data } = await apiClient.put<ApiSuccessResponse<Voucher>>(`/vouchers/${id}`, payload);
    return data.data;
  },

  async deleteVoucher(id: string): Promise<void> {
    await apiClient.delete(`/vouchers/${id}`);
  },

  // ─── Settings ──────────────────────────────────────────────

  async getSettings(): Promise<SystemSetting[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<SystemSetting[]>>('/settings');
    return data.data;
  },

  async getSetting(key: string): Promise<SystemSetting> {
    const { data } = await apiClient.get<ApiSuccessResponse<SystemSetting>>(`/settings/${key}`);
    return data.data;
  },

  async upsertSetting(key: string, value: string, description?: string): Promise<SystemSetting> {
    const { data } = await apiClient.put<ApiSuccessResponse<SystemSetting>>(`/settings/${key}`, {
      value,
      description,
    });
    return data.data;
  },

  async deleteSetting(key: string): Promise<void> {
    await apiClient.delete(`/settings/${key}`);
  },

  // ─── Banners ───────────────────────────────────────────────

  async getAllBanners(): Promise<Banner[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<Banner[]>>('/banners/all');
    return data.data;
  },

  async createBanner(payload: Partial<Banner>): Promise<Banner> {
    const { data } = await apiClient.post<ApiSuccessResponse<Banner>>('/banners', payload);
    return data.data;
  },

  async updateBanner(id: string, payload: Partial<Banner>): Promise<Banner> {
    const { data } = await apiClient.put<ApiSuccessResponse<Banner>>(`/banners/${id}`, payload);
    return data.data;
  },

  async deleteBanner(id: string): Promise<void> {
    await apiClient.delete(`/banners/${id}`);
  },

  // ─── Reviews (Admin) ───────────────────────────────────────

  async getAdminReviews(params?: { page?: number; limit?: number }): Promise<PaginatedResponse<import('@/types/api.types').Review>> {
    const { data } = await apiClient.get<PaginatedResponse<import('@/types/api.types').Review>>('/reviews', { params });
    return data;
  },

  // ─── Suppliers (requires backend routes) ───────────────────

  async getSuppliers(params?: { page?: number; limit?: number; search?: string }): Promise<PaginatedResponse<Supplier>> {
    const { data } = await apiClient.get<PaginatedResponse<Supplier>>('/suppliers', { params });
    return data;
  },

  async createSupplier(payload: CreateSupplierPayload): Promise<Supplier> {
    const { data } = await apiClient.post<ApiSuccessResponse<Supplier>>('/suppliers', payload);
    return data.data;
  },

  async updateSupplier(id: string, payload: Partial<CreateSupplierPayload>): Promise<Supplier> {
    const { data } = await apiClient.put<ApiSuccessResponse<Supplier>>(`/suppliers/${id}`, payload);
    return data.data;
  },

  async deleteSupplier(id: string): Promise<void> {
    await apiClient.delete(`/suppliers/${id}`);
  },

  // ─── Audit Logs (requires backend routes) ──────────────────

  async getAuditLogs(params?: { page?: number; limit?: number; userId?: string }): Promise<PaginatedResponse<AuditLog>> {
    const { data } = await apiClient.get<PaginatedResponse<AuditLog>>('/audit-logs', { params });
    return data;
  },

  // ─── VNPay Logs ────────────────────────────────────────────

  async getVNPayLogs(params?: VNPayLogParams): Promise<PaginatedResponse<VNPayLog>> {
    const cleaned: Record<string, unknown> = {};
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== '') {
          cleaned[key] = value;
        }
      }
    }
    const { data } = await apiClient.get<PaginatedResponse<VNPayLog>>('/vnpay-logs', {
      params: cleaned,
    });
    return data;
  },

  // ─── Email Templates ──────────────────────────────────────────

  async getEmailTemplates(): Promise<{ data: EmailTemplate[] }> {
    const { data } = await apiClient.get<{ data: EmailTemplate[] }>('/email-templates');
    return data;
  },

  async getEmailTemplate(slug: string): Promise<EmailTemplate> {
    const { data } = await apiClient.get<EmailTemplate>(`/email-templates/${slug}`);
    return data;
  },

  async updateEmailTemplate(slug: string, payload: { subject?: string; body?: string; isActive?: boolean }): Promise<EmailTemplate> {
    const { data } = await apiClient.put<EmailTemplate>(`/email-templates/${slug}`, payload);
    return data;
  },

  // ─── Returns / Refunds ────────────────────────────────────────

  async getReturnRequests(params?: { page?: number; limit?: number; status?: string; search?: string }): Promise<PaginatedResponse<ReturnRequest>> {
    const { data } = await apiClient.get<PaginatedResponse<ReturnRequest>>('/returns', { params });
    return data;
  },

  async getReturnRequest(id: string): Promise<ReturnRequest> {
    const { data } = await apiClient.get<ReturnRequest>(`/returns/${id}`);
    return data;
  },

  async approveReturn(id: string, payload: { refundAmount: number; adminNotes?: string }): Promise<unknown> {
    const { data } = await apiClient.put(`/returns/${id}/approve`, payload);
    return data;
  },

  async rejectReturn(id: string, payload: { adminNotes: string }): Promise<unknown> {
    const { data } = await apiClient.put(`/returns/${id}/reject`, payload);
    return data;
  },

  async processRefund(id: string, payload: { refundAmount: number; refundMethod: string; adminNotes?: string }): Promise<unknown> {
    const { data } = await apiClient.post(`/returns/${id}/refund`, payload);
    return data;
  },

  async cancelReturn(id: string, payload: { adminNotes: string }): Promise<unknown> {
    const { data } = await apiClient.put(`/returns/${id}/cancel`, payload);
    return data;
  },

  // ─── Materials ──────────────────────────────────────────────

  async getMaterials(productId?: string, active?: boolean): Promise<Material[]> {
    const params: Record<string, string> = {};
    if (productId) params.productId = productId;
    if (active !== undefined) params.active = String(active);
    const { data } = await apiClient.get<ApiSuccessResponse<Material[]>>('/materials', { params });
    return data.data;
  },

  async createMaterial(payload: { productId: string; value: string; label: string; colorHex?: string | null; displayOrder?: number; isActive?: boolean }): Promise<Material> {
    const { data } = await apiClient.post<ApiSuccessResponse<Material>>('/materials', payload);
    return data.data;
  },

  async updateMaterial(id: string, payload: Partial<{ value: string; label: string; colorHex: string | null; displayOrder: number; isActive: boolean }>): Promise<Material> {
    const { data } = await apiClient.put<ApiSuccessResponse<Material>>(`/materials/${id}`, payload);
    return data.data;
  },

  async deleteMaterial(id: string): Promise<void> {
    await apiClient.delete(`/materials/${id}`);
  },

  // ─── Sizes ──────────────────────────────────────────────────

  async getSizes(productId?: string, active?: boolean): Promise<Size[]> {
    const params: Record<string, string> = {};
    if (productId) params.productId = productId;
    if (active !== undefined) params.active = String(active);
    const { data } = await apiClient.get<ApiSuccessResponse<Size[]>>('/sizes', { params });
    return data.data;
  },

  async createSize(payload: { productId: string; value: string; unit?: string; displayOrder?: number; isActive?: boolean }): Promise<Size> {
    const { data } = await apiClient.post<ApiSuccessResponse<Size>>('/sizes', payload);
    return data.data;
  },

  async updateSize(id: string, payload: Partial<{ value: string; unit: string; displayOrder: number; isActive: boolean }>): Promise<Size> {
    const { data } = await apiClient.put<ApiSuccessResponse<Size>>(`/sizes/${id}`, payload);
    return data.data;
  },

  async deleteSize(id: string): Promise<void> {
    await apiClient.delete(`/sizes/${id}`);
  },
};
