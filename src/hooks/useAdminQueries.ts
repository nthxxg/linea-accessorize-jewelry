import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/adminService';
import type {
  AdminProductParams,
  AdminOrderParams,
  AdminUserParams,
  CreateProductPayload,
  UpdateProductPayload,
  InventoryTransactionPayload,
  CreateSupplierPayload,
  CreateGrnPayload,
  InventoryStats,
} from '@/services/adminService';
import type { OrderStatus, Category, Voucher } from '@/types/api.types';

// ─── Reports ────────────────────────────────────────────────

export function useAdminDashboard() {
  return useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: adminService.getDashboard,
  });
}

export function useRevenue(range?: string) {
  return useQuery({
    queryKey: ['admin', 'revenue', range],
    queryFn: () => adminService.getRevenue(range),
  });
}

export function useOrdersByStatus() {
  return useQuery({
    queryKey: ['admin', 'orders-by-status'],
    queryFn: adminService.getOrdersByStatus,
  });
}

export function useTopSelling(limit = 10) {
  return useQuery({
    queryKey: ['admin', 'top-selling', limit],
    queryFn: () => adminService.getTopSelling(limit),
  });
}

export function useProductsByStatus() {
  return useQuery({
    queryKey: ['admin', 'products-by-status'],
    queryFn: adminService.getProductsByStatus,
  });
}

export function useProductsByCategory() {
  return useQuery({
    queryKey: ['admin', 'products-by-category'],
    queryFn: adminService.getProductsByCategory,
  });
}

export function useRevenueComparison(params: {
  dateFrom?: string;
  dateTo?: string;
  compare?: boolean;
}) {
  return useQuery({
    queryKey: ['admin', 'revenue-comparison', params],
    queryFn: () => adminService.getRevenueComparison(params),
  });
}

export function useRevenueByCategory(params?: { dateFrom?: string; dateTo?: string }) {
  return useQuery({
    queryKey: ['admin', 'revenue-by-category', params],
    queryFn: () => adminService.getRevenueByCategory(params),
  });
}

export function useCustomerAnalytics(limit = 20) {
  return useQuery({
    queryKey: ['admin', 'customer-analytics', limit],
    queryFn: () => adminService.getCustomerAnalytics(limit),
  });
}

// ─── Products (Admin) ───────────────────────────────────────

export function useAdminProducts(params?: AdminProductParams) {
  return useQuery({
    queryKey: ['admin', 'products', params],
    queryFn: () => adminService.getAdminProducts(params),
  });
}

export function useAdminProduct(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'product', id],
    queryFn: () => adminService.getAdminProduct(id!),
    enabled: !!id,
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, imageFiles }: { payload: CreateProductPayload; imageFiles?: File[] }) =>
      adminService.createProduct(payload, imageFiles),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['admin', 'inventory'] });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload, imageFiles }: { id: string; payload: UpdateProductPayload; imageFiles?: File[] }) =>
      adminService.updateProduct(id, payload, imageFiles),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['admin', 'product'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['product'] });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.deleteProduct(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['product'] });
    },
  });
}

export function useBulkUpdateStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productIds, status }: { productIds: string[]; status: string }) =>
      adminService.bulkUpdateStatus(productIds, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

// ─── Variants (Admin) ───────────────────────────────────────

export function useAdminVariants(productId: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'variants', productId],
    queryFn: () => adminService.getProductVariants(productId!),
    enabled: !!productId,
  });
}

export function useUpdateVariant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, variantId, payload }: { productId: string; variantId: string; payload: Record<string, unknown> }) =>
      adminService.updateVariant(productId, variantId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'variants'] });
      qc.invalidateQueries({ queryKey: ['admin', 'product'] });
    },
  });
}

export function useDeleteVariant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, variantId }: { productId: string; variantId: string }) =>
      adminService.deleteVariant(productId, variantId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'variants'] });
      qc.invalidateQueries({ queryKey: ['admin', 'product'] });
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
    },
  });
}

export function useBulkDeleteVariants() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, variantIds }: { productId: string; variantIds: string[] }) =>
      adminService.bulkDeleteVariants(productId, variantIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'variants'] });
      qc.invalidateQueries({ queryKey: ['admin', 'product'] });
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
    },
  });
}

export function useGenerateVariants() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, axes, basePrice, baseSku }: { productId: string; axes: Record<string, string[]>; basePrice?: number; baseSku?: string }) =>
      adminService.generateVariants(productId, axes, basePrice, baseSku),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'variants'] });
      qc.invalidateQueries({ queryKey: ['admin', 'product'] });
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      // Backend's generateVariants auto-inserts Material records when the
      // Material axis is used; keep the materials cache in sync so the edit
      // form sees them immediately.
      qc.invalidateQueries({ queryKey: ['materials'] });
    },
  });
}

// ─── Orders (Admin) ─────────────────────────────────────────

export function useAdminOrders(params?: AdminOrderParams) {
  return useQuery({
    queryKey: ['admin', 'orders', params],
    queryFn: () => adminService.getAdminOrders(params),
  });
}

export function useAdminOrder(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'order', id],
    queryFn: () => adminService.getAdminOrder(id!),
    enabled: !!id,
  });
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, staffNote }: { id: string; status: OrderStatus; staffNote?: string }) =>
      adminService.updateOrderStatus(id, status, staffNote),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'orders'] });
      qc.invalidateQueries({ queryKey: ['admin', 'order'] });
    },
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      adminService.cancelOrder(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'orders'] });
      qc.invalidateQueries({ queryKey: ['admin', 'order'] });
    },
  });
}

export function useConfirmRefund() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) => adminService.confirmRefund(orderId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'order'] });
      qc.invalidateQueries({ queryKey: ['admin', 'payment-reconciliation'] });
    },
  });
}

// ─── Categories (Admin mutations) ───────────────────────────

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<Category>) => adminService.createCategory(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Category> }) =>
      adminService.updateCategory(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.deleteCategory(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  });
}

// ─── Users (Admin) ──────────────────────────────────────────

export function useAdminUsers(params?: AdminUserParams) {
  return useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: () => adminService.getUsers(params),
  });
}

export function useAdminUser(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'user', id],
    queryFn: () => adminService.getUser(id!),
    enabled: !!id,
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Parameters<typeof adminService.createUser>[0]) =>
      adminService.createUser(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<import('@/types/api.types').User> }) =>
      adminService.updateUser(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      qc.invalidateQueries({ queryKey: ['admin', 'user'] });
    },
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.deleteUser(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

export function useUserAnalytics(id: string | null) {
  return useQuery({
    queryKey: ['admin', 'user-analytics', id],
    queryFn: () => adminService.getUserAnalytics(id!),
    enabled: !!id,
  });
}

// ─── Inventory ──────────────────────────────────────────────

export function useInventory(params?: { page?: number; limit?: number; search?: string; status?: string; stockLevel?: 'low' | 'out' | 'in'; categoryId?: string }) {
  return useQuery({
    queryKey: ['admin', 'inventory', params],
    queryFn: () => adminService.getInventory(params),
  });
}

export function useGrnProductPicker(params: { search?: string; includeDraft?: boolean; includeInactive?: boolean }) {
  const status = params.includeInactive
    ? 'ACTIVE,INACTIVE,DRAFT'
    : params.includeDraft ? 'ACTIVE,DRAFT' : 'ACTIVE';
  return useQuery({
    queryKey: ['admin', 'inventory', 'grn-picker', status, params.search ?? ''],
    queryFn: () => adminService.getInventory({
      limit: 500,
      status,
      search: params.search || undefined,
    }),
    staleTime: 60 * 1000,
  });
}

export function useLowStock() {
  return useQuery({
    queryKey: ['admin', 'low-stock'],
    queryFn: adminService.getLowStock,
  });
}

export function useInventoryStats() {
  return useQuery<InventoryStats>({
    queryKey: ['admin', 'inventory-stats'],
    queryFn: adminService.getInventoryStats,
  });
}

export function useCreateInventoryTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: InventoryTransactionPayload) =>
      adminService.createInventoryTransaction(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'inventory'] }),
  });
}

// ─── GRN ────────────────────────────────────────────────────

export function useGrns(params?: { page?: number; limit?: number; search?: string; status?: string }) {
  return useQuery({
    queryKey: ['admin', 'grn', params],
    queryFn: () => adminService.getGrns(params),
  });
}

export function useGrnDetail(id: string | null) {
  return useQuery({
    queryKey: ['admin', 'grn', id],
    queryFn: () => adminService.getGrnDetail(id!),
    enabled: !!id,
  });
}

export function useCreateGrn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateGrnPayload) => adminService.createGrn(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'grn'] });
      qc.invalidateQueries({ queryKey: ['admin', 'inventory'] });
    },
  });
}

export function useConfirmGrn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: import('@/services/adminService').ConfirmGrnPayload }) =>
      adminService.confirmGrn(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'grn'] });
      qc.invalidateQueries({ queryKey: ['admin', 'inventory'] });
      qc.invalidateQueries({ queryKey: ['admin', 'inventory-stats'] });
      qc.invalidateQueries({ queryKey: ['admin', 'low-stock'] });
    },
  });
}

export function useRejectGrn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      adminService.rejectGrn(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'grn'] });
    },
  });
}

export function useBulkImport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ supplierId, rows }: { supplierId: string; rows: { sku: string; quantity: number; costPrice?: number }[] }) =>
      adminService.bulkImport(supplierId, rows),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'grn'] });
      qc.invalidateQueries({ queryKey: ['admin', 'inventory'] });
    },
  });
}

export function useUpdateGrn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: import('@/services/adminService').UpdateGrnPayload }) =>
      adminService.updateGrn(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'grn'] });
    },
  });
}

export function useDeleteGrn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.deleteGrn(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'grn'] });
    },
  });
}

// ─── Vouchers ───────────────────────────────────────────────

export function useAdminVouchers(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['admin', 'vouchers', params],
    queryFn: () => adminService.getVouchers(params),
  });
}

export function useCreateVoucher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<Voucher>) => adminService.createVoucher(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'vouchers'] }),
  });
}

export function useUpdateVoucher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Voucher> }) =>
      adminService.updateVoucher(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'vouchers'] }),
  });
}

export function useDeleteVoucher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.deleteVoucher(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'vouchers'] }),
  });
}

// ─── Settings ───────────────────────────────────────────────

export function useSettings() {
  return useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: adminService.getSettings,
  });
}

export function useUpsertSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ key, value, description }: { key: string; value: string; description?: string }) =>
      adminService.upsertSetting(key, value, description),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'settings'] }),
  });
}

export function useDeleteSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (key: string) => adminService.deleteSetting(key),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'settings'] }),
  });
}

// ─── Banners ────────────────────────────────────────────────

export function useAdminBanners() {
  return useQuery({
    queryKey: ['admin', 'banners'],
    queryFn: adminService.getAllBanners,
  });
}

export function useCreateBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<import('@/services/adminService').Banner>) =>
      adminService.createBanner(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'banners'] }),
  });
}

export function useUpdateBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<import('@/services/adminService').Banner> }) =>
      adminService.updateBanner(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'banners'] }),
  });
}

export function useDeleteBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.deleteBanner(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'banners'] }),
  });
}

// ─── Admin Reviews ──────────────────────────────────────────

export function useAdminReviews(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['admin', 'reviews', params],
    queryFn: () => adminService.getAdminReviews(params),
  });
}

// ─── Suppliers ──────────────────────────────────────────────

export function useAdminSuppliers(params?: { page?: number; limit?: number; search?: string }) {
  return useQuery({
    queryKey: ['admin', 'suppliers', params],
    queryFn: () => adminService.getSuppliers(params),
  });
}

export function useCreateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateSupplierPayload) => adminService.createSupplier(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'suppliers'] }),
  });
}

export function useUpdateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CreateSupplierPayload> }) =>
      adminService.updateSupplier(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'suppliers'] }),
  });
}

export function useDeleteSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.deleteSupplier(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'suppliers'] }),
  });
}

// ─── Audit Logs ─────────────────────────────────────────────

export function useAuditLogs(params?: { page?: number; limit?: number; userId?: string }) {
  return useQuery({
    queryKey: ['admin', 'audit-logs', params],
    queryFn: () => adminService.getAuditLogs(params),
  });
}

// ─── VNPay Logs ─────────────────────────────────────────────

export function useVNPayLogs(params?: import('@/services/adminService').VNPayLogParams) {
  return useQuery({
    queryKey: ['admin', 'vnpay-logs', params],
    queryFn: () => adminService.getVNPayLogs(params),
  });
}

// ─── Materials ──────────────────────────────────────────────

export function useMaterials(productId?: string, active?: boolean) {
  return useQuery({
    queryKey: ['materials', productId, active],
    queryFn: () => adminService.getMaterials(productId, active),
  });
}

export function useCreateMaterial() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Parameters<typeof adminService.createMaterial>[0]) =>
      adminService.createMaterial(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['materials'] }),
  });
}

export function useUpdateMaterial() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof adminService.updateMaterial>[1] }) =>
      adminService.updateMaterial(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['materials'] }),
  });
}

export function useDeleteMaterial() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.deleteMaterial(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['materials'] });
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['admin', 'product'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['product'] });
    },
  });
}

// ─── Sizes ──────────────────────────────────────────────────

export function useSizes(productId?: string, active?: boolean) {
  return useQuery({
    queryKey: ['sizes', productId, active],
    queryFn: () => adminService.getSizes(productId, active),
  });
}

export function useCreateSize() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Parameters<typeof adminService.createSize>[0]) =>
      adminService.createSize(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sizes'] }),
  });
}

export function useUpdateSize() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof adminService.updateSize>[1] }) =>
      adminService.updateSize(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sizes'] }),
  });
}

export function useDeleteSize() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.deleteSize(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sizes'] }),
  });
}

// ─── Returns / Refunds ──────────────────────────────────────

export interface ReturnRequestParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

const invalidateReturnQueries = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: ['admin', 'returnRequests'] });
  qc.invalidateQueries({ queryKey: ['admin', 'returnRequest'] });
  qc.invalidateQueries({ queryKey: ['admin', 'notifications'] });
  qc.invalidateQueries({ queryKey: ['admin', 'orders'] });
};

export function useReturnRequests(params?: ReturnRequestParams) {
  return useQuery({
    queryKey: ['admin', 'returnRequests', params],
    queryFn: () => adminService.getReturnRequests(params),
  });
}

export function useReturnRequestDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'returnRequest', id],
    queryFn: () => adminService.getReturnRequest(id!),
    enabled: !!id,
  });
}

export function useApproveReturn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { refundAmount: number; adminNotes?: string } }) =>
      adminService.approveReturn(id, payload),
    onSuccess: () => invalidateReturnQueries(qc),
  });
}

export function useRejectReturn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { adminNotes: string } }) =>
      adminService.rejectReturn(id, payload),
    onSuccess: () => invalidateReturnQueries(qc),
  });
}

export function useProcessReturnRefund() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { refundAmount: number; refundMethod: string; adminNotes?: string };
    }) => adminService.processRefund(id, payload),
    onSuccess: () => invalidateReturnQueries(qc),
  });
}

export function useCancelReturn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { adminNotes: string } }) =>
      adminService.cancelReturn(id, payload),
    onSuccess: () => invalidateReturnQueries(qc),
  });
}
