import { useEffect } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import ScrollToTop from "./components/ScrollToTop";
import DevHealthCheck from "./components/DevHealthCheck";
import { useAuthStore } from "@/stores/authStore";
import { useCartSync } from "@/hooks/useCartSync";
import Index from "./pages/Index";
import Category from "./pages/Category";
import ProductDetail from "./pages/ProductDetail";
import Checkout from "./pages/Checkout";
import NotFound from "./pages/NotFound";
import OurStory from "./pages/about/OurStory";
import Sustainability from "./pages/about/Sustainability";
import SizeGuide from "./pages/about/SizeGuide";
import CustomerCare from "./pages/about/CustomerCare";
import StoreLocator from "./pages/about/StoreLocator";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import SignInPage from "./pages/SignInPage";
import SignUpPage from "./pages/SignUpPage";
import ResetPassWord from "./pages/ResetPassWord";
import GuestRoute from "./components/auth/GuestRoute";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import AdminRoute from "./components/auth/AdminRoute";
import AccountLayout from "./pages/account/AccountLayout";
import AccountDashboard from "./pages/account/AccountDashboard";
import EditProfile from "./pages/account/EditProfile";
import ManageAddresses from "./pages/account/ManageAddresses";
import ChangePassword from "./pages/account/ChangePassword";
import OrderHistory from "./pages/account/OrderHistory";
import OrderDetail from "./pages/account/OrderDetail";
import SearchResults from "./pages/SearchResults";
import VerifyEmail from "./pages/VerifyEmail";
import Wishlist from "./pages/Wishlist";
import Notifications from "./pages/Notifications";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminBrands from "./pages/admin/AdminBrands";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminInventory from "./pages/admin/AdminInventory";
import AdminVouchers from "./pages/admin/AdminVouchers";
import AdminReports from "./pages/admin/AdminReports";
import AdminSuppliers from "./pages/admin/AdminSuppliers";
import AdminStaff from "./pages/admin/AdminStaff";
import AdminSystemSettings from "./pages/admin/AdminSystemSettings";
import AdminContent from "./pages/admin/AdminContent";
import AdminMarketing from "./pages/admin/AdminMarketing";
import Compare from "./pages/Compare";
import FAQ from "./pages/about/FAQ";
import ShoppingGuide from "./pages/about/ShoppingGuide";
import Blog from "./pages/Blog";
import BlogDetail from "./pages/BlogDetail";
import AdminAuditLogs from "./pages/admin/AdminAuditLogs";
import CartPage from "./pages/Cart";
import OrderConfirmation from "./pages/OrderConfirmation";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,     // Data stays fresh for 5 minutes
      retry: 1,                       // Retry failed requests once
      refetchOnWindowFocus: false,    // Don't refetch on tab switch
    },
  },
});

const App = () => {
  // Hydrate auth state on app startup
  // Checks if there's a valid access token in localStorage
  const hydrate = useAuthStore((s) => s.hydrate);
  useEffect(() => { hydrate(); }, [hydrate]);

  // Sync cart with server for authenticated users
  useCartSync();

  return (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <TooltipProvider>
        {/* Sonner toast provider — sole toast system (legacy shadcn Toaster removed) */}
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* public router */}
            {/* Home router */}
            <Route path="/" element={<Index />} />

            {/* Auth router — redirects to / if already logged in */}
            <Route element={<GuestRoute />}>
              <Route path="/signin" element={<SignInPage />} />
              <Route path="/signup" element={<SignUpPage />} />
              <Route path="/reset-password" element={<ResetPassWord />} />
            </Route>

            {/* Category / Product / Checkout */}
            <Route path="/category/:category" element={<Category />} />
            <Route path="/product/:productId" element={<ProductDetail />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/order-confirmation/:orderId" element={<OrderConfirmation />} />

            {/* Admin routes — requires ADMIN or STAFF role */}
            <Route element={<AdminRoute />}>
              <Route path="/dashboard" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="orders" element={<AdminOrders />} />
                <Route path="categories" element={<AdminCategories />} />
                <Route path="brands" element={<AdminBrands />} />
                <Route path="customers" element={<AdminCustomers />} />
                <Route path="inventory" element={<AdminInventory />} />
                <Route path="vouchers" element={<AdminVouchers />} />
                <Route path="reports" element={<AdminReports />} />
                <Route path="suppliers" element={<AdminSuppliers />} />
                <Route path="staff" element={<AdminStaff />} />
                <Route path="settings" element={<AdminSystemSettings />} />
                <Route path="content" element={<AdminContent />} />
                <Route path="marketing" element={<AdminMarketing />} />
                <Route path="audit-logs" element={<AdminAuditLogs />} />
              </Route>
            </Route>

            {/* Account routes — protected, requires authentication */}
            <Route element={<ProtectedRoute />}>
              <Route path="/account" element={<AccountLayout />}>
                <Route index element={<AccountDashboard />} />
                <Route path="dashboard" element={<AccountDashboard />} />
                <Route path="profile" element={<EditProfile />} />
                <Route path="addresses" element={<ManageAddresses />} />
                <Route path="change-password" element={<ChangePassword />} />
                <Route path="orders" element={<OrderHistory />} />
                <Route path="orders/:orderId" element={<OrderDetail />} />
              </Route>
            </Route>

            {/* About router */}
            <Route path="/about/our-story" element={<OurStory />} />
            <Route path="/about/sustainability" element={<Sustainability />} />
            <Route path="/about/size-guide" element={<SizeGuide />} />
            <Route path="/about/customer-care" element={<CustomerCare />} />
            <Route path="/about/store-locator" element={<StoreLocator />} />
            <Route path="/about/faq" element={<FAQ />} />
            <Route path="/about/shopping-guide" element={<ShoppingGuide />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-of-service" element={<TermsOfService />} />
            {/* Blog routes */}
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogDetail />} />
            {/* Not Found router */}
            <Route path="/compare" element={<Compare />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        {/* Dev-only: shows backend connection status dot */}
        <DevHealthCheck />
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
  );
};

export default App;
