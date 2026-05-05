import { useQuery } from '@tanstack/react-query';
import { productService } from '@/services/productService';
import type { ProductQueryParams } from '@/services/productService';

export function useProducts(params?: ProductQueryParams) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => productService.getProducts(params),
    enabled: !!params,
  });
}

export function useProduct(slug: string | undefined) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => productService.getProduct(slug!),
    enabled: !!slug,
  });
}

export function useProductById(id: string | undefined, enabled: boolean = true) {
  return useQuery({
    queryKey: ['product', 'by-id', id],
    queryFn: () => productService.getProductById(id!),
    enabled: !!id && enabled,
    retry: false, // 404 is a meaningful "unavailable" signal — don't retry
  });
}

export function useFeaturedProducts(limit = 8) {
  return useQuery({
    queryKey: ['products', 'featured', limit],
    queryFn: () => productService.getFeaturedProducts(limit),
  });
}

export function useRelatedProducts(slug: string | undefined) {
  return useQuery({
    queryKey: ['products', 'related', slug],
    queryFn: () => productService.getRelatedProducts(slug!),
    enabled: !!slug,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: productService.getCategories,
  });
}

export function useCategoryTree() {
  return useQuery({
    queryKey: ['categories', 'tree'],
    queryFn: productService.getCategoryTree,
    staleTime: 5 * 60 * 1000,
  });
}

export function useDistinctMaterials() {
  return useQuery({
    queryKey: ['materials', 'distinct'],
    queryFn: productService.getDistinctMaterials,
    staleTime: 5 * 60 * 1000,
  });
}

export function useProductVariants(productId: string | undefined) {
  return useQuery({
    queryKey: ['product-variants', productId],
    queryFn: () => productService.getProductVariants(productId!),
    enabled: !!productId,
  });
}

