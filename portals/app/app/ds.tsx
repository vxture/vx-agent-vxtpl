"use client";

import { forwardRef, useEffect, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { ThemeProvider as PersistentThemeProvider, useTheme as usePersistentTheme } from "next-themes";
import { BRAND } from "@vxtpl/shared/brand";
import { Button, CONTENT_WIDTH_LIMITS, ContentWidthProvider, ControlledThemeProvider, DENSITY_STORAGE_KEY, FullscreenProvider, PREFERENCE_CONSTANTS,
  THEME_CONSTANTS, ViewHeader as DesignViewHeader, type ContentWidth, type ThemeContextValue } from "@vxture/design-system";

// The single client boundary through which server components reach the design
// system.
//
// It exists because of a packaging defect, not a preference. The umbrella's
// main entry is `"use client"` AND uses `export *` (to re-export design-ui and
// design-tokens), and Next.js rejects that combination outright the moment a
// SERVER component imports it:
//
//   Error: It's currently unsupported to use "export *" in a client boundary.
//          Please use named exports instead.
//
// So `app/layout.tsx` cannot import the DS at all, even to render a provider.
// Re-exporting by name from our own client module gives Next a boundary it
// accepts, and confines the workaround to one file with the reason attached.
// Reported upstream on vxture/vxture-platform#268.
//
// Client components (`product-gate.tsx`) may import the DS directly - the rule
// only bites when the server graph reaches it.

export {
  agentAnimatedSrc,
  agentStaticSrc,
  AgentAvatar,
  ShellAgentButton,
  ShellBrand,
  ShellBootScreen,
  ShellFullscreenToggle,
  ShellIconButton,
  ShellIconGroup,
  ShellLegalFooter,
  ShellLocaleSwitcher,
  ShellPanelContent,
  ShellPanelControlRow,
  ContentWidthContainer,
  useContentWidth,
  ShellScopeButton,
  ShellSearchBox,
  ShellSidebarNav,
  ShellThemeToggle,
  ShellUserMenu,
  type ShellNavSection,
  useTheme,
} from "@vxture/design-system";

// The layout and surface components, re-exported for the same reason with a
// different cause.
//
// `@vxture/design-system/server` exists so React Server Components can use
// these, and it cannot: its chunk imports icons from `@phosphor-icons/react`,
// which calls `createContext` at module scope and ships NO `"use client"`
// directive. Pulled into an RSC graph that throws on sight -
// `TypeError: (0 , react.createContext) is not a function` - and the page 500s.
//
// Nothing catches it earlier. `tsc` is clean, the names all exist at runtime
// (`design-system.test.ts` checks that and passes), and the component diff
// reviews cleanly. Only rendering the page finds it.
//
// Re-exporting through this client boundary puts the icon library where it can
// legally live. The pages stay server components - only the rendering of these
// presentational shells moves - so server-only work like `serviceIdentity()`
// is unaffected. Reported on vxture/vxture-platform#268.
export {
  Banner,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Grid,
  Section,
  Stack,
  StatusBadge,
} from "@vxture/design-system/server";

/**
 * The interactive controls, from the client entry.
 *
 * They are only usable from a client component anyway, but they are re-exported
 * here so the repo has ONE import path for the design system. That is the point
 * of this file more than any individual re-export: vxtpl is copied, and an
 * `import ... from "@vxture/design-system/server"` pasted from a client page
 * into a server page is a 500 with a stack trace that names React, not the DS.
 * Routing everything through here means the trap cannot be copied.
 */
export {
  Button,
  Checkbox,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DataTable,
  DetailList,
  DetailRow,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Icon,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
  NativeSelect,
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SectionHeader,
  SegmentedControl,
  ShellSidebarFrame,
  ShellPanelContext,
  ShellPanelRow,
  ShellPanelSection,
  ShellPanelToolbar,
  Textarea,
  WorkCard,
} from "@vxture/design-system";

// Apply the shared title separator to every product ViewHeader.
export const ViewHeader = forwardRef<HTMLElement, ComponentPropsWithoutRef<typeof DesignViewHeader>>(
  function ViewHeader({ className, ...props }, ref) {
    return <DesignViewHeader ref={ref} className={className ? "vxtpl-view-header " + className : "vxtpl-view-header"} {...props} />;
  },
);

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
