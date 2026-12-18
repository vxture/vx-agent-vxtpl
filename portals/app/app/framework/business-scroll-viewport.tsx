/**
 * Scroll viewport shared by document-oriented business pages.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Layout
 * @author AI-Generated
 * @date 2026-11-28
 */

"use client";

import type { ReactNode } from "react";

export function BusinessScrollViewport({ children, lang }: { children: ReactNode; lang?: string }) {
  const zh = lang?.startsWith("zh");

  return (
    <div className="business-scroll-frame" lang={lang}>
      <div
        className="business-scroll-viewport"
        tabIndex={0}
        role="region"
        aria-label={zh ? "\u4e3b\u5185\u5bb9\u6eda\u52a8\u533a" : "Main content scroll area"}
      >
        {children}
      </div>

    </div>
  );
}
