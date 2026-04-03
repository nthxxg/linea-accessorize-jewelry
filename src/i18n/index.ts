import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import common from '@/locales/vi/common.json';
import auth from '@/locales/vi/auth.json';
import admin from '@/locales/vi/admin.json';
import adminSettings from '@/locales/vi/adminSettings.json';
import shop from '@/locales/vi/shop.json';
import account from '@/locales/vi/account.json';
import validation from '@/locales/vi/validation.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    lng: 'vi',
    fallbackLng: 'vi',
    defaultNS: 'common',
    ns: ['common', 'auth', 'admin', 'adminSettings', 'shop', 'account', 'validation'],
    resources: {
      vi: { common, auth, admin, adminSettings, shop, account, validation },
    },
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
