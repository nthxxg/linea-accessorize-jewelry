import type { Role } from "@/types/api.types";

// ─── Page Access ─────────────────────────────────────────────────────────────
// Which dashboard pages each role can see in the sidebar / navigate to.

const ADMIN_AND_STAFF: readonly Role[] = ["ADMIN", "STAFF"] as const;
const ADMIN_ONLY: readonly Role[] = ["ADMIN"] as const;

/**
 * Map of dashboard paths → roles that may access them.
 * Paths are matched by prefix (e.g. "/quan-tri/products" matches "/quan-tri/products/123").
 */
const PAGE_ACCESS: Record<string, readonly Role[]> = {
  "/quan-tri":             ADMIN_AND_STAFF,
  "/quan-tri/san-pham":    ADMIN_AND_STAFF,
  "/quan-tri/danh-muc":    ADMIN_ONLY,

  "/quan-tri/don-hang":    ADMIN_AND_STAFF,
  "/quan-tri/doi-tra":     ADMIN_AND_STAFF,
  "/quan-tri/khach-hang":  ADMIN_AND_STAFF,
  "/quan-tri/khuyen-mai":  ADMIN_ONLY,
  "/quan-tri/tiep-thi":    ADMIN_ONLY,
  "/quan-tri/kho-hang":    ADMIN_AND_STAFF,
  "/quan-tri/nha-cung-cap": ADMIN_ONLY,
  "/quan-tri/nhan-vien":   ADMIN_ONLY,
  "/quan-tri/bao-cao":     ADMIN_ONLY,
  "/quan-tri/cai-dat":     ADMIN_ONLY,
  "/quan-tri/noi-dung":    ADMIN_ONLY,
  "/quan-tri/nhat-ky":       ADMIN_ONLY,
  "/quan-tri/nhat-ky-vnpay": ADMIN_AND_STAFF,
};

export function hasPageAccess(path: string, role: Role): boolean {
  // Exact match first
  if (PAGE_ACCESS[path]) return PAGE_ACCESS[path].includes(role);
  // Prefix match for sub-pages (e.g. /quan-tri/orders/123)
  for (const [pagePath, roles] of Object.entries(PAGE_ACCESS)) {
    if (path.startsWith(pagePath + "/")) return roles.includes(role);
  }
  return false;
}

// ─── Action Permissions ──────────────────────────────────────────────────────

export type ActionKey =
  | "product:delete"
  | "product:publish"
  | "category:delete"
  | "material:delete"
  | "size:delete"
  | "supplier:delete"
  | "order:force-cancel"
  | "grn:approve"
  | "grn:reject"
  | "grn:delete";

const ACTION_PERMISSIONS: Record<ActionKey, readonly Role[]> = {
  "product:delete":     ADMIN_ONLY,
  "product:publish":    ADMIN_ONLY,
  "category:delete":    ADMIN_ONLY,
  "material:delete":    ADMIN_AND_STAFF,
  "size:delete":        ADMIN_AND_STAFF,
  "supplier:delete":    ADMIN_ONLY,
  "order:force-cancel": ADMIN_ONLY,
  "grn:approve":        ADMIN_ONLY,
  "grn:reject":         ADMIN_ONLY,
  "grn:delete":         ADMIN_ONLY,
};

export function hasActionPermission(action: ActionKey, role: Role): boolean {
  return ACTION_PERMISSIONS[action]?.includes(role) ?? false;
}
