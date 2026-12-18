/**
 * Shared desktop and compact product navigation.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Component
 * @author AI-Generated
 * @date 2026-11-28
 */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { productExperience, productRoutes } from "./product-experience";
import { useProductPreferences } from "./product-preferences";

export function ProductNavigation() {
  const pathname = usePathname();
  const { locale } = useProductPreferences();
  const zh = locale === "zh-CN";
  const label = zh ? "\u4ea7\u54c1\u5bfc\u822a" : "Product navigation";

  const navigation = [
    { label: zh ? "\u9996\u9875" : "Home", href: productRoutes.home },
    { label: zh ? "\u6211\u7684\u5de5\u4f5c" : "My work", href: productRoutes.work },
    { label: zh ? "AI \u5bf9\u8bdd" : "Chat", href: productRoutes.chat },
    ...(productExperience.example ? [productExperience.example] : []),
    { label: zh ? "\u5e73\u53f0\u63a5\u5165\u6f14\u793a" : "Platform integration", href: productRoutes.platformCheck },
  ];

  function links(onFollow?: () => void) {
    return navigation.map(({ label: text, href }) => (
      <Link key={href} href={href}
        aria-current={pathname === href || pathname.startsWith(href + "/") && href !== productRoutes.home ? "page" : undefined}
        onClick={onFollow}>
        {text}
      </Link>
    ));
  }

  return <nav className="product-framework-nav" data-header-group="5" aria-label={label}>{links()}</nav>;
}
