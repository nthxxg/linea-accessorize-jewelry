import type { TFunction } from "i18next";
import type { ProductStatus } from "@/types/api.types";

export const PRODUCT_STATUS_VALUES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "ACTIVE",
  "INACTIVE",
  "DELETED",
] as const satisfies readonly ProductStatus[];

const LABEL_KEYS: Record<ProductStatus, string> = {
  DRAFT: "products.statusDraft",
  PENDING_APPROVAL: "products.statusPendingApproval",
  ACTIVE: "products.statusActive",
  INACTIVE: "products.statusInactive",
  DELETED: "products.statusDeleted",
};

export function getProductStatusLabel(
  status: ProductStatus,
  t: TFunction<"admin">,
): string {
  return t(LABEL_KEYS[status] as never);
}

const BADGE_CLASS: Record<ProductStatus, string> = {
  ACTIVE: "bg-green-100 text-green-700 border-green-200",
  INACTIVE: "bg-gray-100 text-gray-500 border-gray-200",
  DRAFT: "bg-yellow-100 text-yellow-700 border-yellow-200",
  PENDING_APPROVAL: "bg-blue-100 text-blue-600 border-blue-200",
  DELETED: "bg-red-100 text-red-600 border-red-200",
};

export function getProductStatusBadgeClass(status: ProductStatus): string {
  return BADGE_CLASS[status] ?? BADGE_CLASS.ACTIVE;
}
