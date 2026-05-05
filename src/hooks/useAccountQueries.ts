import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { addressService } from '@/services/addressService';
import type { AddressPayload } from '@/services/addressService';
import { userService } from '@/services/userService';
import { orderService } from '@/services/orderService';
import { useAuthStore } from '@/stores/authStore';
import type { Order } from '@/types/api.types';

// ── Address Queries ──────────────────────────────────────────

export function useAddresses() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['addresses'],
    queryFn: addressService.getAddresses,
    enabled: isAuthenticated,
  });
}

export function useCreateAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: AddressPayload) => addressService.createAddress(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }),
  });
}

export function useUpdateAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AddressPayload }) =>
      addressService.updateAddress(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }),
  });
}

export function useDeleteAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => addressService.deleteAddress(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }),
  });
}

export function useSetDefaultAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => addressService.setDefaultAddress(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }),
  });
}

// ── Profile Mutations ────────────────────────────────────────

export function useUpdateProfile() {
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: (payload: { firstName: string; lastName: string; phone?: string }) =>
      userService.updateProfile(payload),
    onSuccess: (updatedUser) => setUser(updatedUser),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) =>
      userService.changePassword(currentPassword, newPassword),
  });
}

export function useUploadAvatar() {
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: (formData: FormData) => userService.uploadAvatar(formData),
    onSuccess: (updatedUser) => setUser(updatedUser),
  });
}

// ── Order Queries ────────────────────────────────────────────

export function useMyOrders(params?: { page?: number; limit?: number; status?: string }) {
  return useQuery({
    queryKey: ['myOrders', params],
    queryFn: () => orderService.getMyOrders(params),
  });
}

export function useOrderDetail(orderId: string | undefined) {
  return useQuery({
    queryKey: ['myOrders', 'detail', orderId],
    queryFn: () => orderService.getOrder(orderId!),
    enabled: !!orderId,
  });
}

export function useCancelMyOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason: string }) =>
      orderService.cancelOrder(orderId, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['myOrders'] }),
  });
}
