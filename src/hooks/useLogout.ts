import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "sonner";

/**
 * Returns a handleLogout function that navigates to "/" before clearing auth
 * state, preventing a GuestRoute race condition where isAuthenticated flips to
 * false before navigation settles (see Navigation.tsx for full explanation).
 */
export function useLogout() {
  const navigate = useNavigate();
  const { t } = useTranslation('account');
  const logout = useAuthStore((s) => s.logout);

  return () => {
    navigate("/");
    const minDelay = new Promise<void>((r) => setTimeout(r, 1000));
    toast.promise(Promise.all([logout(), minDelay]), {
      loading: t("toast.logoutLoading"),
      success: t("toast.logoutSuccess"),
      error: t("toast.logoutError"),
    });
  };
}
