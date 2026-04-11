/**
 * Shared cascading Province → District → Ward picker.
 * Data source: https://provinces.open-api.vn/api/
 *
 * Used by ManageAddresses (account) and Checkout page to keep
 * province/district/ward data consistent across the app.
 */
import { useProvinces, useDistricts, useWards } from "@/hooks/useProvinces";

export interface LocationValue {
  province: string;
  provinceCode: number | null;
  district: string;
  districtCode: number | null;
  ward: string;
  wardCode: number | null;
}

interface AddressLocationPickerProps {
  value: LocationValue;
  onChange: (value: LocationValue) => void;
  /** Render variant: "native" uses plain <select>, "shadcn" uses shadcn Select */
  variant?: "native" | "shadcn";
  disabled?: boolean;
  /** Extra className applied to each select element */
  selectClassName?: string;
  /** Labels — pass false to hide */
  labels?: {
    province?: string;
    district?: string;
    ward?: string;
  } | false;
}

const EMPTY_LOCATION: LocationValue = {
  province: "",
  provinceCode: null,
  district: "",
  districtCode: null,
  ward: "",
  wardCode: null,
};

export default function AddressLocationPicker({
  value,
  onChange,
  disabled,
  selectClassName = "",
}: AddressLocationPickerProps) {
  const { data: provinces = [], isLoading: loadingProvinces } = useProvinces();
  const { data: districts = [], isLoading: loadingDistricts } = useDistricts(value.provinceCode);
  const { data: wards = [], isLoading: loadingWards } = useWards(value.districtCode);

  const handleProvinceChange = (code: number) => {
    const name = provinces.find((p) => p.code === code)?.name ?? "";
    onChange({
      ...EMPTY_LOCATION,
      province: name,
      provinceCode: code,
    });
  };

  const handleDistrictChange = (code: number) => {
    const name = districts.find((d) => d.code === code)?.name ?? "";
    onChange({
      ...value,
      district: name,
      districtCode: code,
      ward: "",
      wardCode: null,
    });
  };

  const handleWardChange = (code: number) => {
    const name = wards.find((w) => w.code === code)?.name ?? "";
    onChange({
      ...value,
      ward: name,
      wardCode: code,
    });
  };

  const baseSelectClass =
    "flex h-10 w-full rounded-none border border-input bg-background px-3 py-2 text-sm font-light focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="space-y-3">
      {/* Province */}
      <select
        value={value.provinceCode ?? ""}
        onChange={(e) => handleProvinceChange(Number(e.target.value))}
        disabled={disabled || loadingProvinces}
        className={`${baseSelectClass} ${selectClassName}`}
      >
        <option value="">
          {loadingProvinces ? "Đang tải..." : "Tỉnh / Thành phố"}
        </option>
        {provinces.map((p) => (
          <option key={p.code} value={p.code}>
            {p.name}
          </option>
        ))}
      </select>

      {/* District */}
      <select
        value={value.districtCode ?? ""}
        onChange={(e) => handleDistrictChange(Number(e.target.value))}
        disabled={disabled || !value.provinceCode || loadingDistricts}
        className={`${baseSelectClass} ${selectClassName}`}
      >
        <option value="">
          {loadingDistricts ? "Đang tải..." : "Quận / Huyện"}
        </option>
        {districts.map((d) => (
          <option key={d.code} value={d.code}>
            {d.name}
          </option>
        ))}
      </select>

      {/* Ward */}
      <select
        value={value.wardCode ?? ""}
        onChange={(e) => handleWardChange(Number(e.target.value))}
        disabled={disabled || !value.districtCode || loadingWards}
        className={`${baseSelectClass} ${selectClassName}`}
      >
        <option value="">
          {loadingWards ? "Đang tải..." : "Phường / Xã"}
        </option>
        {wards.map((w) => (
          <option key={w.code} value={w.code}>
            {w.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export { EMPTY_LOCATION };
