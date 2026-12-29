"use client";

import { useEffect, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { ThemeProvider as PersistentThemeProvider, useTheme as usePersistentTheme } from "next-themes";
import { BRAND } from "@vxtpl/shared/brand";
import { Button, CONTENT_WIDTH_LIMITS, ContentWidthProvider, ControlledThemeProvider, DENSITY_STORAGE_KEY, FullscreenProvider, PREFERENCE_CONSTANTS,
  THEME_CONSTANTS, type ContentWidth, type ThemeContextValue } from "@vxture/design-system";

/** Link destinations use the same DS button treatment and keep native navigation. */
export function ButtonLink({ href, children, variant, size }: {
  href: string;
  children: ReactNode;
  variant?: Exclude<ComponentPropsWithoutRef<typeof Button>["variant"], "destructive">;
  size?: ComponentPropsWithoutRef<typeof Button>["size"];
}) {
  return <Button nativeButton={false} render={<a href={href} />} variant={variant} size={size}>{children}</Button>;
}

const contentWidthKey = `${BRAND.productCode}:content-width`;
const contentWidthBoot = `(function(){try{
  var data=document.currentScript.dataset;
  var mode=localStorage.getItem(data.storageKey);
  if(mode!=="narrow"&&mode!=="default"&&mode!=="wide")return;
  var width=Number(data[mode]);
  if(Number.isFinite(width)&&width>0)document.documentElement.style.setProperty("--vx-content-width-boot",width+"px");
}catch(_){}})();`;

export function AppTheme({ children }: { children: ReactNode }) {
  return (
    <PersistentThemeProvider attribute="class" defaultTheme="system" storageKey={THEME_CONSTANTS.STORAGE_KEY}>
      <script data-storage-key={contentWidthKey} data-narrow={CONTENT_WIDTH_LIMITS.narrow}
        data-default={CONTENT_WIDTH_LIMITS.default} data-wide={CONTENT_WIDTH_LIMITS.wide}
        dangerouslySetInnerHTML={{ __html: contentWidthBoot }} />
      <AppThemeBridge><FullscreenProvider>{children}</FullscreenProvider></AppThemeBridge>
    </PersistentThemeProvider>
  );
}

function AppThemeBridge({ children }: { children: ReactNode }) {
  const themePreference = usePersistentTheme();
  const [density, setDensity] = useState<ThemeContextValue["density"]>("default");
  const [fontSize, setFontSize] = useState<ThemeContextValue["fontSize"]>("default");
  const [contentWidth, setContentWidth] = useState<ContentWidth>("default");
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  useEffect(() => {
    try {
      const savedDensity = localStorage.getItem(DENSITY_STORAGE_KEY);
      const savedSize = localStorage.getItem(PREFERENCE_CONSTANTS.FONTSIZE_STORAGE_KEY);
      const savedWidth = localStorage.getItem(contentWidthKey);
      if (savedWidth === "narrow" || savedWidth === "default" || savedWidth === "wide") setContentWidth(savedWidth);
      if (savedDensity === "compact" || savedDensity === "default" || savedDensity === "comfortable") setDensity(savedDensity);
      if (savedSize === "small" || savedSize === "default" || savedSize === "large") setFontSize(savedSize);
    } catch { /* The default display settings remain usable without storage. */ }
    setPreferencesLoaded(true);
  }, []);
  const mode = themePreference.theme === "dark" || themePreference.theme === "light" ? themePreference.theme : "system";
  const theme = themePreference.resolvedTheme === "dark" ? "dark" : "light";
  const value: ThemeContextValue = {
    mode, theme, density, fontSize,
    setMode: themePreference.setTheme,
    setTheme: (next) => {
      if (next === "system" || next === "dark" || next === "light") themePreference.setTheme(next);
    },
    toggle: () => themePreference.setTheme(theme === "dark" ? "light" : "dark"),
    setDensity: (next) => {
      setDensity(next);
      try { localStorage.setItem(DENSITY_STORAGE_KEY, next); } catch {}
    },
    setFontSize: (next) => {
      setFontSize(next);
      try { localStorage.setItem(PREFERENCE_CONSTANTS.FONTSIZE_STORAGE_KEY, next); } catch {}
    },
  };
  return (
    <ControlledThemeProvider value={value}>
      <ContentWidthProvider value={contentWidth} bootstrap={!preferencesLoaded} onValueChange={(next) => {
        setContentWidth(next);
        try { localStorage.setItem(contentWidthKey, next); } catch {}
      }}>
        {children}
      </ContentWidthProvider>
    </ControlledThemeProvider>
  );
}
