/**
 * Vietnamese Administrative Divisions Hooks
 *
 * Cascading province → district → ward selectors using the open API:
 * https://provinces.open-api.vn/api/
 *
 * Data is cached for the entire session (staleTime: Infinity).
 */
import { useQuery } from "@tanstack/react-query";

interface Province {
  code: number;
  name: string;
}

interface District {
  code: number;
  name: string;
}

interface Ward {
  code: number;
  name: string;
}

interface ProvinceDetail {
  code: number;
  name: string;
  districts: District[];
}

interface DistrictDetail {
  code: number;
  name: string;
  wards: Ward[];
}

const BASE_URL = "https://provinces.open-api.vn/api";

export function useProvinces() {
  return useQuery<Province[]>({
    queryKey: ["vn-provinces"],
    queryFn: async () => {
      const res = await fetch(`${BASE_URL}/p/`);
      if (!res.ok) throw new Error("Failed to fetch provinces");
      return res.json();
    },
    staleTime: Infinity,
  });
}

export function useDistricts(provinceCode: number | null) {
  return useQuery<District[]>({
    queryKey: ["vn-districts", provinceCode],
    queryFn: async () => {
      const res = await fetch(`${BASE_URL}/p/${provinceCode}?depth=2`);
      if (!res.ok) throw new Error("Failed to fetch districts");
      const data: ProvinceDetail = await res.json();
      return data.districts;
    },
    enabled: provinceCode !== null,
    staleTime: Infinity,
  });
}

export function useWards(districtCode: number | null) {
  return useQuery<Ward[]>({
    queryKey: ["vn-wards", districtCode],
    queryFn: async () => {
      const res = await fetch(`${BASE_URL}/d/${districtCode}?depth=2`);
      if (!res.ok) throw new Error("Failed to fetch wards");
      const data: DistrictDetail = await res.json();
      return data.wards;
    },
    enabled: districtCode !== null,
    staleTime: Infinity,
  });
}
