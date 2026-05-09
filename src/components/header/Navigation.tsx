import ArrowRight from "lucide-react/dist/esm/icons/arrow-right";
import X from "lucide-react/dist/esm/icons/x";
import User from "lucide-react/dist/esm/icons/user";
import UserCircle from "lucide-react/dist/esm/icons/user-circle";
import UserPlus from "lucide-react/dist/esm/icons/user-plus";
import LogOut from "lucide-react/dist/esm/icons/log-out";
import LayoutDashboard from "lucide-react/dist/esm/icons/layout-dashboard";
import SearchAutocomplete from "./SearchAutocomplete";
import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useLogout } from "@/hooks/useLogout";
import ShoppingBag from "./ShoppingBag";
import { useCartStore, selectCartCount } from "@/stores/cartStore";
import { runCartSelfHeal } from "@/lib/cartSelfHeal";
import { useAuthStore } from "@/stores/authStore";
import { useCategoryTree } from "@/hooks/useProductQueries";
import { useTranslation } from 'react-i18next';

const Navigation = () => {
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [offCanvasType, setOffCanvasType] = useState<'favorites' | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isShoppingBagOpen, setIsShoppingBagOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const { t } = useTranslation('common');

  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isAdminOrStaff = user?.role === 'ADMIN' || user?.role === 'STAFF';
  const handleLogout = useLogout();

  // Body scroll lock when mobile menu is open
  useEffect(() => {
    document.body.classList.toggle('overflow-hidden', isMobileMenuOpen);
    return () => { document.body.classList.remove('overflow-hidden'); };
  }, [isMobileMenuOpen]);

  // Re-resolve any stale cart entries whenever the bag opens (silent best-effort)
  useEffect(() => {
    if (isShoppingBagOpen) {
      runCartSelfHeal();
    }
  }, [isShoppingBagOpen]);

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    if (isUserMenuOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isUserMenuOpen]);

  const cartItems = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const totalItems = useCartStore(selectCartCount);

  // Preload dropdown images for faster display
  useEffect(() => {
    const imagesToPreload = [
      "/rings-collection.png",
      "/earrings-collection.png",
    ];

    imagesToPreload.forEach(src => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const popularSearches = [
    "Nhẫn Vàng",
    "Dây Chuyền Bạc",
    "Bông Tai Ngọc Trai",
    "Vòng Tay Thiết Kế",
    "Nhẫn Cưới",
    "Bộ Sưu Tập Cổ Điển"
  ];

  const { data: categoryTree = [] } = useCategoryTree();

  const navItems = useMemo(() => [
    {
      id: 'shop',
      name: t('nav.shop'),
      href: "/danh-muc/cua-hang",
      submenuItems: categoryTree.map((c) => ({ label: t(`categories.${c.slug}`, c.name), slug: c.slug })),
      images: [
        { src: "/rings-collection.png", alt: t('nav.shopRingsAlt'), label: t('nav.shopRingsLabel'), href: "/danh-muc/nhan" },
        { src: "/earrings-collection.png", alt: t('nav.shopEarringsAlt'), label: t('nav.shopEarringsLabel'), href: "/danh-muc/bong-tai" }
      ]
    },
    {
      id: 'hang-moi',
      name: t('nav.newIn'),
      href: "/danh-muc/hang-moi-trong-tuan",
      submenuItems: [],
      images: [],
    },
    {
      id: 'khuyen-mai',
      name: t('nav.promotions'),
      href: "/khuyen-mai",
      submenuItems: [],
      images: [],
    },
    {
      id: 'uu-dai',
      name: t('nav.deals'),
      href: "/uu-dai",
      submenuItems: [],
      images: [],
    },
    {
      id: 'about',
      name: t('nav.about'),
      href: "/gioi-thieu/cau-chuyen",
      submenuItems: [
        { label: t('nav.ourStory'), slug: "cau-chuyen" },
        { label: t('nav.sustainability'), slug: "phat-trien-ben-vung" },
        { label: t('nav.sizeGuide'), slug: "huong-dan-kich-thuoc" },
        { label: t('nav.customerCare'), slug: "cham-soc-khach-hang" },
        { label: t('nav.storeLocator'), slug: "tim-cua-hang" },
      ],
      images: [
        { src: "/jewelry-workshop.jpg", alt: t('nav.foundersAlt'), label: t('nav.readStory'), href: "/gioi-thieu/cau-chuyen" }
      ]
    }
  ], [categoryTree, t]);

  return (
    <nav className="relative bg-nav/90 backdrop-blur-[10px]">
      <div className="flex items-center justify-between h-16 px-6">
        {/* Mobile hamburger button */}
        <button
          className="lg:hidden p-2 mt-0.5 text-nav-foreground hover:text-nav-hover transition-colors duration-200"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label={t('nav.toggleMenu')}
        >
          <div className="w-5 h-5 relative">
            <span className={`absolute block w-5 h-px bg-current transform transition-all duration-300 ${
              isMobileMenuOpen ? 'rotate-45 top-2.5' : 'top-1.5'
            }`}></span>
            <span className={`absolute block w-5 h-px bg-current transform transition-all duration-300 top-2.5 ${
              isMobileMenuOpen ? 'opacity-0' : 'opacity-100'
            }`}></span>
            <span className={`absolute block w-5 h-px bg-current transform transition-all duration-300 ${
              isMobileMenuOpen ? '-rotate-45 top-2.5' : 'top-3.5'
            }`}></span>
          </div>
        </button>

        {/* Left navigation - Hidden on tablets and mobile */}
        <div className="hidden lg:flex space-x-8">
          {navItems.map((item) => (
            <div
              key={item.id}
              className="relative"
              onMouseEnter={() => setActiveDropdown(item.id)}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <Link
                to={item.href}
                className={`relative text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-sm font-light py-6 block after:absolute after:bottom-4 after:left-0 after:h-px after:bg-current after:transition-all after:duration-300 ${
                  location.pathname.startsWith(item.href) ? "after:w-full" : "after:w-0 hover:after:w-full"
                }`}
              >
                {item.name}
              </Link>
            </div>
          ))}
        </div>

        {/* Center logo */}
        <div className="absolute left-1/2 transform -translate-x-1/2">
          <Link to="/" className="block">
            <img
              src="/LINEA-1.svg"
              alt="LINEA"
              className="h-6 w-auto"
            />
          </Link>
        </div>

        {/* Right icons */}
        <div className="flex items-center space-x-2">
          <div className="hidden lg:block relative" ref={userMenuRef}>
            {isAuthenticated ? (
              <>
                <button
                  className="p-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200"
                  aria-label={t('nav.userMenu')}
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                >
                  <User className="w-5 h-5" />
                </button>
                {isUserMenuOpen && (
                  <div className="absolute right-0 top-full mt-1 w-56 bg-nav border border-border rounded-md shadow-lg z-50 py-2">
                    <div className="px-4 py-2 text-sm text-nav-foreground border-b border-border">
                      {t('nav.greeting', { name: user?.firstName })}
                    </div>
                    {isAdminOrStaff && (
                      <Link
                        to="/quan-tri"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-sm text-nav-foreground hover:text-nav-hover hover:bg-muted transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4" />
                        {t('nav.dashboard')}
                      </Link>
                    )}
                    <Link
                      to="/tai-khoan"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-nav-foreground hover:text-nav-hover hover:bg-muted transition-colors"
                    >
                      <UserCircle className="w-4 h-4" />
                      {t('nav.account')}
                    </Link>
                    <button
                      onClick={() => { setIsUserMenuOpen(false); handleLogout(); }}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-nav-foreground hover:text-destructive hover:bg-destructive/8"
                    >
                      <LogOut className="w-4 h-4" />
                      {t('nav.logout')}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                <button
                  className="p-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200"
                  aria-label={t('nav.loginRegisterAriaLabel')}
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                >
                  <User className="w-5 h-5" />
                </button>
                {isUserMenuOpen && (
                  <div className="absolute right-0 top-full mt-1 w-48 bg-nav border border-border rounded-md shadow-lg z-50 py-2">
                    <Link
                      to="/dang-nhap"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-nav-foreground hover:text-nav-hover hover:bg-muted transition-colors"
                    >
                      <User className="w-4 h-4" />
                      {t('nav.login')}
                    </Link>
                    <Link
                      to="/dang-ky"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-nav-foreground hover:text-nav-hover hover:bg-muted transition-colors"
                    >
                      <UserPlus className="w-4 h-4" />
                      {t('nav.register')}
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
          <button
            className="p-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200"
            aria-label={t('nav.searchAriaLabel')}
            onClick={() => setIsSearchOpen(!isSearchOpen)}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
          </button>
          <button
            className="p-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200 relative"
            aria-label={t('nav.shoppingBag')}
            onClick={() => setIsShoppingBagOpen(true)}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
            </svg>
            {totalItems > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-foreground text-background text-[0.6rem] font-semibold flex items-center justify-center pointer-events-none">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Full width dropdown */}
      {activeDropdown && ((navItems.find(i => i.id === activeDropdown)?.submenuItems.length ?? 0) + (navItems.find(i => i.id === activeDropdown)?.images.length ?? 0)) > 0 && (
        <div
          className="absolute top-full left-0 right-0 bg-nav border-b border-border z-50"
          onMouseEnter={() => setActiveDropdown(activeDropdown)}
          onMouseLeave={() => setActiveDropdown(null)}
        >
          <div className="px-6 py-8">
            <div className="flex justify-between w-full">
              {/* Left side - Menu items */}
              <div className="flex-1">
                <ul className="space-y-2">
                   {navItems
                     .find(item => item.id === activeDropdown)
                     ?.submenuItems.map((subItem, index) => (
                      <li key={index}>
                        <Link
                          to={activeDropdown === 'about' ? `/gioi-thieu/${subItem.slug}` : `/danh-muc/${subItem.slug}`}
                          className="text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-sm font-light block py-2"
                        >
                          {subItem.label}
                        </Link>
                      </li>
                   ))}
                </ul>
              </div>

              {/* Right side - Images */}
              <div className="flex space-x-6">
                {navItems
                  .find(item => item.id === activeDropdown)
                  ?.images.map((image, index) => (
                      <Link key={index} to={image.href} className="w-[400px] h-[280px] cursor-pointer group relative overflow-hidden block">
                        <img
                          src={image.src}
                          alt={image.alt}
                          className="w-full h-full object-cover transition-opacity duration-200 group-hover:opacity-90"
                        />
                        <div className="absolute bottom-2 left-2 text-white text-xs font-light flex items-center gap-1">
                          <span>{image.label}</span>
                          <ArrowRight size={12} />
                        </div>
                      </Link>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search overlay */}
      {isSearchOpen && (
        <SearchAutocomplete onClose={() => setIsSearchOpen(false)} />
      )}

      {/* Mobile navigation menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden absolute top-full left-0 right-0 bg-nav border-b border-border z-50 max-h-[calc(100vh-4rem)] overflow-y-auto">
          <div className="px-6 py-8">
            <div className="space-y-6">
              {navItems.map((item, index) => (
                <div key={item.id}>
                  <Link
                    to={item.href}
                    className="text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-lg font-light block py-2"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {item.name}
                  </Link>
                   {item.submenuItems.length > 0 && (
                   <div className="mt-3 pl-4 space-y-2">
                     {item.submenuItems.map((subItem, subIndex) => (
                       <Link
                         key={subIndex}
                         to={item.id === 'about' ? `/gioi-thieu/${subItem.slug}` : `/danh-muc/${subItem.slug}`}
                         className="text-nav-foreground/70 hover:text-nav-hover text-sm font-light block py-1"
                         onClick={() => setIsMobileMenuOpen(false)}
                       >
                         {subItem.label}
                       </Link>
                     ))}
                   </div>
                   )}
                </div>
              ))}
              {isAuthenticated ? (
                <div className="border-t border-border pt-6 space-y-2">
                  {isAdminOrStaff && (
                    <Link
                      to="/quan-tri"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-lg font-light py-2"
                    >
                      <LayoutDashboard className="w-5 h-5" />
                      {t('nav.dashboard')}
                    </Link>
                  )}
                  <Link
                    to="/tai-khoan"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-lg font-light py-2"
                  >
                    <UserCircle className="w-5 h-5" />
                    {t('nav.account')}
                  </Link>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="flex items-center gap-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-lg font-light py-2"
                  >
                    <LogOut className="w-5 h-5" />
                    {t('nav.logout')}
                  </button>
                </div>
              ) : (
                <div className="border-t border-border pt-6 space-y-3">
                  <Link
                    to="/dang-nhap"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-lg font-light py-2"
                  >
                    <User className="w-5 h-5" />
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/dang-ky"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-lg font-light py-2"
                  >
                    <UserPlus className="w-5 h-5" />
                    {t('nav.register')}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Shopping Bag Component */}
      <ShoppingBag
        isOpen={isShoppingBagOpen}
        onClose={() => setIsShoppingBagOpen(false)}
        cartItems={cartItems}
        totalItems={totalItems}
        updateQuantity={updateQuantity}
        removeItem={removeItem}
        onViewFavorites={() => {
          setIsShoppingBagOpen(false);
          setOffCanvasType('favorites');
        }}
      />

      {/* Favorites Off-canvas overlay */}
      {offCanvasType === 'favorites' && (
        <div className="fixed inset-0 z-50 h-screen">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 h-screen"
            onClick={() => setOffCanvasType(null)}
          />

          {/* Off-canvas panel */}
          <div className="absolute right-0 top-0 h-screen w-96 bg-background border-l border-border animate-slide-in-right flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-lg font-light text-foreground">{t('nav.wishlistTitle')}</h2>
              <button
                onClick={() => setOffCanvasType(null)}
                className="p-2 text-foreground hover:text-muted-foreground transition-colors"
                aria-label={t('actions.close')}
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <p className="text-muted-foreground text-sm mb-6">
                {t('nav.wishlistEmpty')}
              </p>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navigation;
