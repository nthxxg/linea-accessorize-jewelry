import type { Role } from "@/types/api.types";

// ─── Page Access ─────────────────────────────────────────────────────────────
// Which dashboard pages each role can see in the sidebar / navigate to.

const ADMIN_AND_STAFF: readonly Role[] = ["ADMIN", "STAFF"] as const;
const ADMIN_ONLY: readonly Role[] = ["ADMIN"] as const;

/**
 * Map of dashboard paths → roles that may access them.
 * Paths are matched by prefix (e.g. "/dashboard/products" matches "/dashboard/products/123").
 */
const PAGE_ACCESS: Record<string, readonly Role[]> = {
  "/dashboard":           ADMIN_AND_STAFF,
  "/dashboard/products":  ADMIN_AND_STAFF,
  "/dashboard/categories": ADMIN_ONLY,
  "/dashboard/brands":    ADMIN_ONLY,
  "/dashboard/orders":    ADMIN_AND_STAFF,
  "/dashboard/customers": ADMIN_AND_STAFF,
  "/dashboard/vouchers":  ADMIN_ONLY,
  "/dashboard/marketing": ADMIN_ONLY,
  "/dashboard/inventory": ADMIN_AND_STAFF,
  "/dashboard/suppliers": ADMIN_ONLY,
  "/dashboard/staff":     ADMIN_ONLY,
  "/dashboard/reports":   ADMIN_ONLY,
  "/dashboard/settings":  ADMIN_ONLY,
  "/dashboard/content":   ADMIN_ONLY,
  "/dashboard/audit-logs": ADMIN_ONLY,
};

export function hasPageAccess(path: string, role: Role): boolean {
  // Exact match first
  if (PAGE_ACCESS[path]) return PAGE_ACCESS[path].includes(role);
  // Prefix match for sub-pages (e.g. /dashboard/orders/123)
  for (const [pagePath, roles] of Object.entries(PAGE_ACCESS)) {
    if (path.startsWith(pagePath + "/")) return roles.includes(role);
  }
  return false;
}

// ─── Action Permissions ──────────────────────────────────────────────────────

export type ActionKey =
  | "product:delete"
  | "category:delete"
  | "brand:delete"
  | "supplier:delete"
  | "order:force-cancel";

const ACTION_PERMISSIONS: Record<ActionKey, readonly Role[]> = {
  "product:delete":     ADMIN_ONLY,
  "category:delete":    ADMIN_ONLY,
  "brand:delete":       ADMIN_ONLY,
  "supplier:delete":    ADMIN_ONLY,
  "order:force-cancel": ADMIN_ONLY,
};

export function hasActionPermission(action: ActionKey, role: Role): boolean {
  return ACTION_PERMISSIONS[action]?.includes(role) ?? false;
}
