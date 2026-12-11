"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Locale = "en" | "km";

const STORAGE_KEY = "ims_locale";

const DICTIONARY: Record<Locale, Record<string, string>> = {
  en: {
    "header.quickSearch": "Quick search SKUs or pages...",
    "header.notifications": "Live Alerts & Notifications",
    "header.unreadAlerts": "unread alert(s)",
    "header.scanNow": "Scan Now",
    "header.readAll": "Read All",
    "header.settings": "Settings",
    "header.signOut": "Sign Out",
    "header.liveConnected": "Live SSE connected",
    "route.dashboard": "Dashboard",
    "route.products": "Products",
    "route.kitting": "Kitting & BOM",
    "route.categories": "Categories",
    "route.suppliers": "Suppliers",
    "route.supplier-portal": "Supplier Portal",
    "route.portal": "Supplier Portal",
    "route.warehouses": "Warehouses & Bins",
    "route.transfers": "Transfers & Allocations",
    "route.fulfillment": "Fulfillment & Picks",
    "route.returns": "Order Returns (RMA)",
    "route.traceability": "Lot & Serial Traceability",
    "route.shipments": "Shipments & Receiving",
    "route.reordering": "Auto Reordering",
    "route.rtv": "Quarantine & RTV",
    "route.stock": "Stock & Approvals",
    "route.cycle-counts": "Cycle Counts",
    "route.notifications": "Alerts & Notifications",
    "route.analytics": "Valuation & Analytics",
    "route.platform": "Platform & Webhooks",
    "route.users": "Staff & Users",
    "route.settings": "System Settings",
  },
  km: {
    "header.quickSearch": "ស្វែងរក SKU ឬទំព័រ...",
    "header.notifications": "ការជូនដំណឹងផ្ទាល់",
    "header.unreadAlerts": "ការជូនដំណឹងមិនទាន់អាន",
    "header.scanNow": "ស្កេនឥឡូវ",
    "header.readAll": "អានទាំងអស់",
    "header.settings": "ការកំណត់",
    "header.signOut": "ចាកចេញ",
    "header.liveConnected": "ភ្ជាប់ SSE ផ្ទាល់",
    "route.dashboard": "ផ្ទាំងគ្រប់គ្រង",
    "route.products": "ផលិតផល",
    "route.kitting": "ការផ្សំ និង BOM",
    "route.categories": "ប្រភេទទំនិញ",
    "route.suppliers": "អ្នកផ្គត់ផ្គង់",
    "route.supplier-portal": "ផតថលអ្នកផ្គត់ផ្គង់",
    "route.portal": "ផតថលអ្នកផ្គត់ផ្គង់",
    "route.warehouses": "ឃ្លាំង និងទីតាំង",
    "route.transfers": "ការផ្ទេរស្តុក",
    "route.fulfillment": "ការរៀបចំបញ្ជាទិញ",
    "route.returns": "ការប្រគល់ទំនិញ (RMA)",
    "route.traceability": "តាមដានឡូត៍ និងស៊េរី",
    "route.shipments": "ការដឹកជញ្ជូន និងទទួលទំនិញ",
    "route.reordering": "បញ្ជាទិញស្វ័យប្រវត្តិ",
    "route.rtv": "ទំនិញខូច និង RTV",
    "route.stock": "ស្តុក និងការអនុម័ត",
    "route.cycle-counts": "ការរាប់ស្តុក",
    "route.notifications": "ការជូនដំណឹង",
    "route.analytics": "របាយការណ៍ និងតម្លៃស្តុក",
    "route.platform": "ប្រព័ន្ធ និង Webhooks",
    "route.users": "បុគ្គលិក និងអ្នកប្រើប្រាស់",
    "route.settings": "ការកំណត់ប្រព័ន្ធ",
  },
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  toggleLocale: () => void;
  t: (key: string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: "en",
  setLocale: () => {},
  toggleLocale: () => {},
  t: (key, fallback) => fallback ?? key,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "km") {
      setLocaleState(saved);
      document.documentElement.lang = saved;
    }
  }, []);

  const setLocale = useCallback((loc: Locale) => {
    setLocaleState(loc);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, loc);
      document.documentElement.lang = loc;
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "en" ? "km" : "en");
  }, [locale, setLocale]);

  const t = useCallback(
    (key: string, fallback?: string) => {
      return DICTIONARY[locale][key] ?? DICTIONARY.en[key] ?? fallback ?? key;
    },
    [locale]
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, toggleLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
