/**
 * Product Service
 *
 * API calls for products and categories.
 * Used by React Query hooks in useProductQueries.ts.
 *
 * Endpoints:
 *   GET /api/products                    - List products (paginated, filterable)
 *   GET /api/products/slug/:slug         - Get single product by slug
 *   GET /api/products?isFeatured=true    - Get featured products
 *   GET /api/products/related/:slug      - Get related products
 *   GET /api/categories                  - List all active categories
 */
import apiClient from './apiClient';
import type {
  Product,
  ProductListItem,
  ProductVariant,
  Category,
  PaginatedResponse,
  ApiSuccessResponse,
} from '@/types/api.types';

// ─── Query Parameters ───────────────────────────────────────

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'best_selling' | 'discount';
  material?: string;
  color?: string;
  isFeatured?: boolean;
  excludeId?: string;
  onSale?: boolean;
}

// ─── Product API ────────────────────────────────────────────

export const productService = {
  /**
   * Get paginated product list with filters
   */
  async getProducts(params?: ProductQueryParams): Promise<PaginatedResponse<ProductListItem>> {
    const { data } = await apiClient.get<PaginatedResponse<ProductListItem>>('/products', {
      params,
    });
    return data;
  },

  /**
   * Get a single product by slug (includes full details)
   */
  async getProduct(slug: string): Promise<Product> {
    const { data } = await apiClient.get<ApiSuccessResponse<Product>>(
      `/products/slug/${slug}`,
    );
    return data.data;
  },

  /**
   * Get an active product by id. Used by reorder + cart self-heal when a slug
   * has gone stale. Returns 404 for inactive/deleted products.
   */
  async getProductById(id: string): Promise<Product> {
    const { data } = await apiClient.get<ApiSuccessResponse<Product>>(
      `/products/by-id/${id}`,
    );
    return data.data;
  },

  /**
   * Get featured products for the homepage carousel
   */
  async getFeaturedProducts(limit = 8): Promise<PaginatedResponse<ProductListItem>> {
    const { data } = await apiClient.get<PaginatedResponse<ProductListItem>>('/products', {
      params: { isFeatured: true, limit, sort: 'newest' },
    });
    return data;
  },

  /**
   * Get related products by slug
   */
  async getRelatedProducts(slug: string): Promise<ProductListItem[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<ProductListItem[]>>(
      `/products/related/${slug}`,
    );
    return data.data;
  },

  /**
   * Get all categories (paginated, includes inactive — for admin use)
   */
  async getCategories(): Promise<Category[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<Category[]>>('/categories');
    return data.data;
  },

  /**
   * Get active category tree (sorted by displayOrder, only isActive: true)
   */
  async getCategoryTree(): Promise<Category[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<Category[]>>('/categories/tree');
    return data.data;
  },

  /**
   * Get distinct material options across all active products (for filter UI).
   * Server dedupes by Material.label — the canonical identity surfaced to customers.
   */
  async getDistinctMaterials(): Promise<{ label: string; colorHex: string | null }[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<{ label: string; colorHex: string | null }[]>>('/materials/distinct');
    return data.data;
  },

  /**
   * Get active variants for a product
   */
  async getProductVariants(productId: string): Promise<ProductVariant[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<ProductVariant[]>>(
      `/products/${productId}/variants`,
    );
    return data.data;
  },

};
