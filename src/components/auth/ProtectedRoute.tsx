import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

const ProtectedRoute = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitialized = useAuthStore((s) => s.isInitialized);

  // Wait for hydration to complete before deciding
  if (!isInitialized) return null;

  if (!isAuthenticated) return <Navigate to="/dang-nhap" replace />;

  return <Outlet />;
};

export default ProtectedRoute;
