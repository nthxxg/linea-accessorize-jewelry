/**
 * Product Service
 *
 * API calls for products, categories, and brands.
 * Used by React Query hooks in useProductQueries.ts.
 *
 * Endpoints:
 *   GET /api/products                    - List products (paginated, filterable)
 *   GET /api/products/slug/:slug         - Get single product by slug
 *   GET /api/products?isFeatured=true    - Get featured products
 *   GET /api/products/related/:slug      - Get related products
 *   GET /api/categories                  - List all active categories
 *   GET /api/brands                      - List all active brands
 */
import apiClient from './apiClient';
import type {
  Product,
  ProductListItem,
  Category,
  Brand,
  PaginatedResponse,
  ApiSuccessResponse,
} from '@/types/api.types';

// ─── Query Parameters ───────────────────────────────────────

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  categoryId?: string;
  brandId?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'best_selling' | 'discount';
  material?: string;
  color?: string;
  isFeatured?: boolean;
  excludeId?: string;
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
   * Get all active categories
   */
  async getCategories(): Promise<Category[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<Category[]>>('/categories');
    return data.data;
  },

  /**
   * Get all active brands
   */
  async getBrands(): Promise<Brand[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<Brand[]>>('/brands');
    return data.data;
  },
};
