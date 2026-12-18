"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../ds";
import { useProductPreferences } from "./product-preferences";

/** Viewport-level feedback for the actual document or main-content scroller. */
export function PageScrollIndicator({ lang }: { lang?: string }) {
  const marker = useRef<HTMLSpanElement>(null);
  const [atEnd, setAtEnd] = useState<boolean>();
  const { locale } = useProductPreferences();
  const zh = (lang || locale).startsWith("zh");

  useEffect(() => {
    const main = marker.current?.closest("main");
    if (!main) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      let parent: HTMLElement | null = main;
      while (parent && parent !== document.body) {
        if (/(auto|scroll)/.test(getComputedStyle(parent).overflowY)) break;
        parent = parent.parentElement;
      }
      const scroller = parent && parent !== document.body ? parent : document.scrollingElement;
      if (!scroller) return;
      const height = scroller === document.scrollingElement ? document.documentElement.clientHeight : scroller.clientHeight;
      setAtEnd(scroller.scrollHeight - height - Math.max(scroller.scrollTop, 0) <= 2);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resize = new ResizeObserver(schedule);
    resize.observe(main);
    if (main.parentElement) resize.observe(main.parentElement);
    const mutations = new MutationObserver(schedule);
    mutations.observe(main, { childList: true, subtree: true, characterData: true });
    document.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      document.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
    };
  }, []);

  return <>
    <span ref={marker} hidden />
    {atEnd !== undefined && createPortal(<span className="product-page-scroll-hint" aria-hidden="true" data-at-end={atEnd}>
      {atEnd ? (zh ? "\u5df2\u5230\u9875\u9762\u5e95\u90e8" : "End of page") : <Icon name="caret-double-down" size="sm" />}
    </span>, document.body)}
  </>;
}
