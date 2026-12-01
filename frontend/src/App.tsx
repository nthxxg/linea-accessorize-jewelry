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
import PaymentResult from "./pages/PaymentResult";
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
import AdminOrderDetail from "./pages/admin/AdminOrderDetail";
import AdminCategories from "./pages/admin/AdminCategories";

import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminCustomerDetail from "./pages/admin/AdminCustomerDetail";
import AdminInventory from "./pages/admin/AdminInventory";
import AdminVouchers from "./pages/admin/AdminVouchers";
import AdminReports from "./pages/admin/AdminReports";
import AdminSuppliers from "./pages/admin/AdminSuppliers";
import AdminStaff from "./pages/admin/AdminStaff";
import AdminSystemSettings from "./pages/admin/AdminSystemSettings";
import AdminContent from "./pages/admin/AdminContent";
import AdminMarketing from "./pages/admin/AdminMarketing";
import AdminReturnRequests from "./pages/admin/AdminReturnRequests";
import AdminReturnRequestDetail from "./pages/admin/AdminReturnRequestDetail";
import Compare from "./pages/Compare";
import FAQ from "./pages/about/FAQ";
import ShoppingGuide from "./pages/about/ShoppingGuide";
import Blog from "./pages/Blog";
import BlogDetail from "./pages/BlogDetail";
import AdminAuditLogs from "./pages/admin/AdminAuditLogs";
import AdminVNPayLogs from "./pages/admin/AdminVNPayLogs";
import AdminProductForm from "./pages/admin/AdminProductForm";
import CartPage from "./pages/Cart";
import OrderConfirmation from "./pages/OrderConfirmation";
import Promotions from "./pages/Promotions";
import Coupons from "./pages/Coupons";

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
    <ThemeProvider attribute="class" defaultTheme="light" forcedTheme="light" disableTransitionOnChange>
      <TooltipProvider>
        {/* Sonner toast provider — sole toast system (legacy shadcn Toaster removed) */}
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            
            
            <Route path="/" element={<Index />} />

            {/* Auth router — redirects to / if already logged in */}
            <Route element={<GuestRoute />}>
              <Route path="/dang-nhap" element={<SignInPage />} />
              <Route path="/dang-ky" element={<SignUpPage />} />
              <Route path="/dat-lai-mat-khau" element={<ResetPassWord />} />
            </Route>

            {/* Category / Product / Checkout */}
            <Route path="/danh-muc/:category" element={<Category />} />
            <Route path="/khuyen-mai" element={<Promotions />} />
            <Route path="/uu-dai" element={<Coupons />} />
            <Route path="/san-pham/:productId" element={<ProductDetail />} />
            <Route path="/thanh-toan" element={<Checkout />} />
            <Route path="/ket-qua-thanh-toan" element={<PaymentResult />} />
            <Route path="/tim-kiem" element={<SearchResults />} />
            <Route path="/xac-thuc-email" element={<VerifyEmail />} />
            <Route path="/yeu-thich" element={<Wishlist />} />
            <Route path="/thong-bao" element={<Notifications />} />
            <Route path="/gio-hang" element={<CartPage />} />
            <Route path="/xac-nhan-don-hang/:orderId" element={<OrderConfirmation />} />

            {/* Admin routes — requires ADMIN or STAFF role */}
            <Route element={<AdminRoute />}>
              <Route path="/quan-tri" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="san-pham" element={<AdminProducts />} />
                <Route path="san-pham/them-moi" element={<AdminProductForm />} />
                <Route path="san-pham/:id/chinh-sua" element={<AdminProductForm />} />
                <Route path="don-hang" element={<AdminOrders />} />
                <Route path="don-hang/:orderId" element={<AdminOrderDetail />} />
                <Route path="doi-tra" element={<AdminReturnRequests />} />
                <Route path="doi-tra/:id" element={<AdminReturnRequestDetail />} />
                <Route path="danh-muc" element={<AdminCategories />} />

                <Route path="khach-hang" element={<AdminCustomers />} />
                <Route path="khach-hang/:id" element={<AdminCustomerDetail />} />
                <Route path="kho-hang" element={<AdminInventory />} />
                <Route path="khuyen-mai" element={<AdminVouchers />} />
                <Route path="bao-cao" element={<AdminReports />} />
                <Route path="nha-cung-cap" element={<AdminSuppliers />} />
                <Route path="nhan-vien" element={<AdminStaff />} />
                <Route path="cai-dat" element={<AdminSystemSettings />} />
                <Route path="noi-dung" element={<AdminContent />} />
                <Route path="tiep-thi" element={<AdminMarketing />} />
                <Route path="nhat-ky" element={<AdminAuditLogs />} />
                <Route path="nhat-ky-vnpay" element={<AdminVNPayLogs />} />
              </Route>
            </Route>

            {/* Account routes — protected, requires authentication */}
            <Route element={<ProtectedRoute />}>
              <Route path="/tai-khoan" element={<AccountLayout />}>
                <Route index element={<AccountDashboard />} />
                <Route path="tong-quan" element={<AccountDashboard />} />
                <Route path="ho-so" element={<EditProfile />} />
                <Route path="dia-chi" element={<ManageAddresses />} />
                <Route path="doi-mat-khau" element={<ChangePassword />} />
                <Route path="don-hang" element={<OrderHistory />} />
                <Route path="don-hang/:orderId" element={<OrderDetail />} />
              </Route>
            </Route>

            {/* About router */}
            <Route path="/gioi-thieu/cau-chuyen" element={<OurStory />} />
            <Route path="/gioi-thieu/phat-trien-ben-vung" element={<Sustainability />} />
            <Route path="/gioi-thieu/huong-dan-kich-thuoc" element={<SizeGuide />} />
            <Route path="/gioi-thieu/cham-soc-khach-hang" element={<CustomerCare />} />
            <Route path="/gioi-thieu/tim-cua-hang" element={<StoreLocator />} />
            <Route path="/gioi-thieu/cau-hoi-thuong-gap" element={<FAQ />} />
            <Route path="/gioi-thieu/huong-dan-mua-sam" element={<ShoppingGuide />} />
            <Route path="/chinh-sach-bao-mat" element={<PrivacyPolicy />} />
            <Route path="/dieu-khoan-dich-vu" element={<TermsOfService />} />
            {/* Blog routes */}
            <Route path="/bai-viet" element={<Blog />} />
            <Route path="/bai-viet/:slug" element={<BlogDetail />} />
            {/* Not Found router */}
            <Route path="/so-sanh" element={<Compare />} />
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
