import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

const GuestRoute = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitialized = useAuthStore((s) => s.isInitialized);

  // Wait for hydration to complete before deciding
  if (!isInitialized) return null;

  if (isAuthenticated) return <Navigate to="/" replace />;

  return <Outlet />;
};

export default GuestRoute;
