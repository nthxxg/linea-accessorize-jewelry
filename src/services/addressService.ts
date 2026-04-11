import apiClient from './apiClient';
import type { UserAddress, ApiSuccessResponse } from '@/types/api.types';

export interface AddressPayload {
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

export const addressService = {
  async getAddresses(): Promise<UserAddress[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<UserAddress[]>>(
      '/users/me/addresses',
    );
    return data.data;
  },

  async createAddress(payload: AddressPayload): Promise<UserAddress> {
    const { data } = await apiClient.post<ApiSuccessResponse<UserAddress>>(
      '/users/me/addresses',
      payload,
    );
    return data.data;
  },

  async updateAddress(id: string, payload: AddressPayload): Promise<UserAddress> {
    const { data } = await apiClient.put<ApiSuccessResponse<UserAddress>>(
      `/users/me/addresses/${id}`,
      payload,
    );
    return data.data;
  },

  async deleteAddress(id: string): Promise<void> {
    await apiClient.delete(`/users/me/addresses/${id}`);
  },

  async setDefaultAddress(id: string): Promise<UserAddress> {
    const { data } = await apiClient.put<ApiSuccessResponse<UserAddress>>(
      `/users/me/addresses/${id}/default`,
    );
    return data.data;
  },
};
