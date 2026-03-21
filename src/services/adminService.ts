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
  PaginatedResponse,
  ApiSuccessResponse,
} from '@/types/api.types';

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
}

export interface ProductImageUploadResult {
  url: string;
  publicId: string;
}

export interface CreateProductPayload {
  name: string;
  slug?: string;
  description?: string;
  shortDescription?: string;
  price: number;
  discountPrice?: number;
  costPrice?: number;
  stockQuantity: number;
  minStockLevel?: number;
  sku?: string;
  barcode?: string;
  material?: string;
  color?: string;
  weight?: number;
  status?: string;
  isFeatured?: boolean;
  hasVariants?: boolean;
  metaTitle?: string;
  metaDescription?: string;
  categoryId: string;
  images?: ProductImageInput[];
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
}

// ─── Admin User Types ───────────────────────────────────────

export interface AdminUserParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  isActive?: boolean;
}

// ─── Inventory Types ────────────────────────────────────────

export interface InventoryItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  stockQuantity: number;
  minStockLevel: number;
  imageUrl?: string;
}

export interface InventoryTransactionPayload {
  productId: string;
  type: 'IN' | 'OUT' | 'ADJUSTMENT';
  quantity: number;
  reason?: string;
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

// ─── Helpers ─────────────────────────────────────────────────

function buildProductFormData(
  payload: CreateProductPayload | UpdateProductPayload,
  imageFiles?: File[],
): FormData {
  const fd = new FormData();
  const { images, ...scalar } = payload;

  for (const [key, value] of Object.entries(scalar)) {
    if (value === undefined || value === null) continue;
    fd.append(key, String(value));
  }

  // Existing images (URLs already in Cloudinary) go as a JSON string
  if (images && images.length > 0) {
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

  async createVariant(
    productId: string,
    payload: { sku: string; price: number; attributes: { name: string; value: string }[]; stockQuantity?: number; discountPrice?: number; costPrice?: number; weight?: number; isActive?: boolean },
  ): Promise<import('@/types/api.types').ProductVariant> {
    const { data } = await apiClient.post<ApiSuccessResponse<import('@/types/api.types').ProductVariant>>(
      `/products/${productId}/variants`,
      payload,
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
      orderStatus: status,
      staffNote,
    });
    return data.data;
  },

  async cancelOrder(id: string): Promise<Order> {
    const { data } = await apiClient.put<ApiSuccessResponse<Order>>(`/orders/${id}/cancel`);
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

  // ─── Inventory ─────────────────────────────────────────────

  async getInventory(params?: { page?: number; limit?: number; search?: string }): Promise<PaginatedResponse<InventoryItem>> {
    const { data } = await apiClient.get<PaginatedResponse<InventoryItem>>('/inventory', { params });
    return data;
  },

  async getLowStock(): Promise<InventoryItem[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<InventoryItem[]>>('/inventory/low-stock');
    return data.data;
  },

  async createInventoryTransaction(payload: InventoryTransactionPayload): Promise<void> {
    await apiClient.post('/inventory', payload);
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
};
