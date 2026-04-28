import { Link } from "react-router-dom";
import { useCategoryTree } from "@/hooks/useProductQueries";
import { useTranslation } from 'react-i18next';

const Footer = () => {
  const { data: categories = [] } = useCategoryTree();
  const { t } = useTranslation('common');
  return (
    <footer className="w-full text-foreground pt-8 pb-2 px-6 border-t border-border mt-16" style={{ backgroundColor: '#e2e2e2' }}>
      <div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-8">
          {/* Brand - Left side */}
          <div>
            <img
              src="/Linea_Jewelry_Inc-2.svg"
              alt="Linea Jewelry Inc."
              className="mb-4 h-6 w-auto dark:invert"
            />

            {/* Contact Information */}
            <div className="space-y-2 text-sm font-light text-muted-foreground">
              <div>
                <p className="font-normal text-foreground mb-1">{t('footer.address')}</p>
                <p>{t('footer.addressLine1')}</p>
                <p>{t('footer.addressLine2')}</p>
              </div>
              <div>
                <p className="font-normal text-foreground mb-1 mt-3">{t('footer.contact')}</p>
                <p>+84 (123) 555-0123</p>
                <p>lineajewelry.work@gmail.com</p>
              </div>
            </div>

            {/* Social Media */}
            <div className="flex items-center gap-4 mt-6">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Instagram"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Facebook"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
              </a>
              <a
                href="https://tiktok.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label="TikTok"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>
              </a>
            </div>
          </div>

          {/* Link lists - Right side */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Shop */}
            <div>
              <h4 className="text-sm font-normal mb-4">{t('footer.shopSection')}</h4>
              <ul className="space-y-2">
                <li><Link to="/danh-muc/hang-moi-trong-tuan" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">{t('footer.newIn')}</Link></li>
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <Link to={`/danh-muc/${cat.slug}`} className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">
                      {t(`categories.${cat.slug}`, cat.name)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Support */}
            <div>
              <h4 className="text-sm font-normal mb-4">{t('footer.support')}</h4>
              <ul className="space-y-2">
                <li><Link to="/gioi-thieu/huong-dan-kich-thuoc" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">{t('footer.sizeGuide')}</Link></li>
                <li><Link to="/gioi-thieu/cham-soc-khach-hang" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">{t('footer.customerCare')}</Link></li>
                <li><Link to="/gioi-thieu/huong-dan-mua-sam" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">{t('footer.buyingGuide')}</Link></li>
                <li><Link to="/gioi-thieu/tim-cua-hang" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">{t('footer.storeLocator')}</Link></li>
                <li><Link to="/gioi-thieu/cau-hoi-thuong-gap" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">{t('footer.faq')}</Link></li>
              </ul>
            </div>

            {/* About */}
            <div>
              <h4 className="text-sm font-normal mb-4">{t('footer.aboutSection')}</h4>
              <ul className="space-y-2">
                <li><Link to="/gioi-thieu/cau-chuyen" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">{t('footer.story')}</Link></li>
                <li><Link to="/gioi-thieu/phat-trien-ben-vung" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">{t('footer.sustainability')}</Link></li>
                <li><Link to="/bai-viet" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">{t('footer.blog')}</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom section */}
      <div className="border-t border-border -mx-6 px-6 pt-2">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <p className="text-sm font-light text-muted-foreground mb-1 md:mb-0">
            {t('footer.copyright', { year: new Date().getFullYear() })}
          </p>
          <div className="flex space-x-6">
            <Link to="/chinh-sach-bao-mat" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">
              {t('footer.privacyPolicy')}
            </Link>
            <Link to="/dieu-khoan-dich-vu" className="text-sm font-light text-muted-foreground hover:text-foreground transition-colors">
              {t('footer.termsOfService')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
