/**
 * Product-local preferences shared by the public and workspace chrome.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Configuration
 * @author AI-Generated
 * @date 2026-11-28
 */

"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { BRAND } from "@vxtpl/shared/brand";
import type { EntryLocale } from "../access/entry-copy";

export type ContentWidthPreference = "narrow" | "default" | "wide";
const widthKey = BRAND.productCode + "-content-width";
const localeKey = BRAND.productCode + "-entry-locale";

export const productLocales = [
  { locale: "zh-CN", nativeName: "\u7b80\u4f53\u4e2d\u6587" },
  { locale: "en-US", nativeName: "English" },
] as const;

function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The current tab still applies the preference.
  }
}

const Preferences = createContext<{
  locale: EntryLocale;
  width: ContentWidthPreference;
  setLocale: (value: EntryLocale) => void;
  setWidth: (value: ContentWidthPreference) => void;
} | null>(null);

export function ProductPreferences({ children }: { children: ReactNode }) {
  const [locale, updateLocale] = useState<EntryLocale>("zh-CN");
  const [width, updateWidth] = useState<ContentWidthPreference>("default");

  useEffect(() => {
    try {
      const savedWidth = localStorage.getItem(widthKey);
      if (savedWidth === "narrow" || savedWidth === "wide") updateWidth(savedWidth);
      if (localStorage.getItem(localeKey) === "en-US") updateLocale("en-US");
    } catch {
      // Default preferences remain available when storage is blocked.
    }
    return () => { delete document.documentElement.dataset.vxtplContentWidth; };
  }, []);

  useEffect(() => { document.documentElement.dataset.vxtplContentWidth = width; }, [width]);

  return (
    <Preferences.Provider value={{
      locale, width,
      setLocale: (value) => { updateLocale(value); remember(localeKey, value); },
      setWidth: (value) => { updateWidth(value); remember(widthKey, value); },
    }}>
      {children}
    </Preferences.Provider>
  );
}

export function useProductPreferences() {
  const preferences = useContext(Preferences);
  if (!preferences) throw new Error("ProductPreferences is required");
  return preferences;
}
