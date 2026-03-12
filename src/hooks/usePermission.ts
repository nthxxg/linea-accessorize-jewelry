import { useAuthStore } from "@/stores/authStore";
import { hasActionPermission, type ActionKey } from "@/config/permissions";

export function usePermission() {
  const role = useAuthStore((s) => s.user?.role);
  return {
    can: (action: ActionKey) => (role ? hasActionPermission(action, role) : false),
    role,
  };
}
