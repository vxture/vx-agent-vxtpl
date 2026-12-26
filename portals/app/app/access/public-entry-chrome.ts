"use client";

import { useEffect, useState } from "react";
import { BRAND } from "@vxtpl/shared/brand";
import type { Plane } from "@vxturestudio/app-framework/contracts";
import type { GateLocale } from "@vxturestudio/app-framework/gates";

const localeKey = `${BRAND.productCode}-entry-locale`;
const legalPaths = ["terms", "privacy", "copyright"] as const;
const legalLabels = {
  "zh-CN": ["服务条款", "隐私政策", "版权声明"],
  "en-US": ["Terms of service", "Privacy policy", "Copyright notice"],
} as const;

export function usePublicEntryChrome(plane: Plane) {
  const [locale, setLocale] = useState<GateLocale>("zh-CN");
  useEffect(() => {
    try {
      if (localStorage.getItem(localeKey) === "en-US") setLocale("en-US");
    } catch { /* Public entry still works without browser storage. */ }
  }, []);

  return {
    productName: BRAND.displayName,
    ...BRAND.publicEntry[plane],
    brandHref: plane === "workforce" ? "/operations" : "/",
    logoSrc: "/logo.svg",
    locale,
    onLocaleChange(next: GateLocale) {
      setLocale(next);
      try { localStorage.setItem(localeKey, next); } catch {}
    },
    copyright: `© ${new Date().getUTCFullYear()} VXTURE · RUYIN`,
    legalLinks: legalPaths.map((path, index) => ({
      label: legalLabels[locale][index],
      href: `https://vxture.com/${locale}/legal/${path}`,
    })),
    websiteHref: "https://vxture.com",
  };
}
