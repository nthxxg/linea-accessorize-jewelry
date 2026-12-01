import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatVND(amount: number | string): string {
  return `₫${Number(amount).toLocaleString("en-US")}`;
}

// ─── Date/Time helpers (Vietnam timezone) ──────────────────────────────────
// Quy ước: BE lưu UTC, FE quy đổi sang giờ VN tại điểm hiển thị/nhập liệu.
// LUÔN truyền explicit `timeZone: 'Asia/Ho_Chi_Minh'` cho mọi Intl API —
// không phụ thuộc browser TZ của admin. ĐỪNG xoá option timeZone "cho gọn".

const VN_TIMEZONE = "Asia/Ho_Chi_Minh";

export function formatVNDateTime(iso: string | Date | null | undefined): string {
  if (!iso) return "";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "";
  const datePart = d.toLocaleDateString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
    timeZone: VN_TIMEZONE,
  });
  const timePart = d.toLocaleTimeString("vi-VN", {
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hour12: false,
    timeZone: VN_TIMEZONE,
  });
  return `${datePart}, ${timePart} GMT+7`;
}

export function formatVNDate(iso: string | Date | null | undefined): string {
  if (!iso) return "";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
    timeZone: VN_TIMEZONE,
  });
}

// Tách ISO UTC → { date: "yyyy-MM-dd", time: "HH:mm" } theo giờ VN (dùng prefill form).
export function isoToVNFormParts(iso: string | null | undefined): { date: string; time: string } {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "" };
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: VN_TIMEZONE,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? "";
  // `en-CA` cho ra hour "24" thay vì "00" khi nửa đêm — normalize.
  const hour = get("hour") === "24" ? "00" : get("hour");
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${hour}:${get("minute")}`,
  };
}

// Gộp "yyyy-MM-dd" + "HH:mm" (giờ VN) → ISO UTC, giây = 0.
// Dùng offset +07:00 explicit để JS engine parse đúng bất kể browser TZ.
export function vnFormPartsToISO(date: string, time: string): string {
  if (!date || !time) return "";
  return new Date(`${date}T${time}:00+07:00`).toISOString();
}
