/**
 * Product Service
 *
 * API calls for products, categories, and brands.
 * Used by React Query hooks in components.
 *
 * Endpoints (Phase 2 backend implementation):
 *   GET /api/products              - List products (paginated, filterable)
 *   GET /api/products/:idOrSlug    - Get single product by ID or slug
 *   GET /api/products/featured     - Get featured products (for homepage)
 *   GET /api/categories            - List all active categories
 *   GET /api/brands                - List all active brands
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
  categorySlug?: string;
  brandId?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'best_selling' | 'discount';
  material?: string;
  color?: string;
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
   * Get a single product by ID or slug (includes full details)
   */
  async getProduct(idOrSlug: string): Promise<Product> {
    const { data } = await apiClient.get<ApiSuccessResponse<Product>>(
      `/products/${idOrSlug}`,
    );
    return data.data;
  },

  /**
   * Get featured products for the homepage carousel
   */
  async getFeaturedProducts(): Promise<ProductListItem[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<ProductListItem[]>>(
      '/products/featured',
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
