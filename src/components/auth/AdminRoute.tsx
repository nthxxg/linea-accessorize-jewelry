import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";

/**
 * Route guard for dashboard pages.
 * - Unauthenticated → redirect to /signin
 * - CUSTOMER role → redirect to / (home)
 * - ADMIN or STAFF → render child routes
 */
const AdminRoute = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const role = useAuthStore((s) => s.user?.role);

  // Wait for hydration to complete before deciding
  if (!isInitialized) return null;

  if (!isAuthenticated) return <Navigate to="/dang-nhap" replace />;

  if (role === "CUSTOMER") return <Navigate to="/" replace />;

  return <Outlet />;
};

export default AdminRoute;
