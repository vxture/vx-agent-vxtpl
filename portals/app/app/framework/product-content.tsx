/**
 * Center content container for public and workspace pages.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Component
 * @author AI-Generated
 * @date 2026-11-25
 */

import type { ReactNode } from "react";
import { BusinessScrollViewport } from "./business-scroll-viewport";
import { PageScrollIndicator } from "./page-scroll-indicator";
import "./product-framework.css";

const contentWidths = {
  narrow: "1280",
  default: "1536",
  wide: "1920",
  "1536": "1536",
  "1920": "1920",
} as const;

export type ProductContentWidth = keyof typeof contentWidths;

export function ProductContent({
  children,
  width,
  className = "",
  layout,
  lang,
}: {
  children: ReactNode;
  width?: ProductContentWidth;
  className?: string;
  layout?: "business";
  lang?: string;
}) {
  const content = (
    <main
      className={`product-framework-content ${className}`}
      data-content-width={width ? contentWidths[width] : undefined}
      data-content-layout={layout}
      lang={lang}
    >
      {children}
      <PageScrollIndicator lang={lang} />
    </main>
  );

  return layout === "business" ? (
    <BusinessScrollViewport lang={lang}>{content}</BusinessScrollViewport>
  ) : content;
}
