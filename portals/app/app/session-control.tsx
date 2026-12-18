"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useSessionRevocation } from "./auth/session-events-client";
import { displayNameFor, workspaceLabelFor, type DisplayIdentity } from "./auth/lib/display";
import {
  Popover, PopoverTrigger, ShellPanelContent,
  ShellPanelHeader, ShellPanelRow, ShellPanelSection, ShellPreferencePanel, ShellScopeButton,
  ShellUserMenu, StatusBadge, useTheme,
} from "./ds";
import { productLocales, useProductPreferences } from "./framework/product-preferences";
import { gateLoginHref } from "./access/destination";

const consoleUrl = process.env.NEXT_PUBLIC_CONSOLE_URL ?? "https://console.vxture.com";
const accountsUrl = process.env.NEXT_PUBLIC_ACCOUNTS_URL ?? "https://accounts.vxture.com";
const appCenterUrl = process.env.NEXT_PUBLIC_APP_CENTER_URL ?? "https://ruyin.work";

// Authenticated chrome only. Sign-in and recovery belong to the access gate.

type ProductSessionState = { authenticated: boolean; user?: DisplayIdentity; tier?: string | null };
const SessionContext = createContext<ProductSessionState | null>(null);
const PreviewContext = createContext(false);
const LocalFallbackContext = createContext(false);
export function ProductSessionEnvironment({ children, localFallback }: { children: ReactNode; localFallback: boolean }) {
  return <LocalFallbackContext.Provider value={localFallback}>{children}</LocalFallbackContext.Provider>;
}
const previewIdentity: ProductSessionState = { authenticated: true, tier: "pro", user: {
  displayName: "Preview user", activeOrgShortName: "Ruyin",
  activeOrgName: "\u5982\u5f71\u667a\u80fd\u79d1\u6280\u6709\u9650\u516c\u53f8", activeOrgType: "organization", activeWorkspaceName: "Preview workspace",
} };

/** Presentation-only fixture, mounted inside the server-guarded framework routes. */
export function ProductSessionPreview({ children }: { children: ReactNode }) {
  return <PreviewContext.Provider value>{children}</PreviewContext.Provider>;
}

export function ProductSession({ children }: { children: ReactNode }) {
  const preview = useContext(PreviewContext);
  const localFallback = useContext(LocalFallbackContext);
  const [state, setState] = useState<ProductSessionState | null>(null);
  useSessionRevocation(state?.authenticated === true, () => setState({ authenticated: false }));
  useEffect(() => {
    const controller = new AbortController();
    fetch("/auth/session", { cache: "no-store", signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<ProductSessionState> : null)
      .then(async (next) => {
        if (controller.signal.aborted) return;
        setState(next);
        if (!next?.authenticated || preview) return;
        const response = await fetch("/api/entitlement", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const envelope = await response.json();
        if (!controller.signal.aborted) setState({ ...next, tier: envelope?.entitlement?.tier });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState(current => current ? { ...current, tier: null } : null);
      });
    return () => controller.abort();
  }, [preview]);
  const display = preview ? previewIdentity : state?.authenticated
    ? { ...state, tier: state.tier ?? (localFallback ? previewIdentity.tier : null),
      user: localFallback ? { ...state.user,
        displayName: state.user?.displayName || previewIdentity.user?.displayName,
        activeOrgName: state.user?.activeOrgName || previewIdentity.user?.activeOrgName,
        activeOrgShortName: state.user?.activeOrgName ? state.user.activeOrgShortName : previewIdentity.user?.activeOrgShortName,
        activeWorkspaceName: state.user?.activeWorkspaceName || previewIdentity.user?.activeWorkspaceName } : state.user }
    : localFallback ? previewIdentity : state;
  return <SessionContext.Provider value={display}>{children}</SessionContext.Provider>;
}

const TIER_LABEL: Record<string, string> = { free: "FREE", starter: "STARTER", pro: "PRO", business: "BIZ", enterprise: "ENT" };

export function SessionTierBadge() {
  const state = useContext(SessionContext);
  const label = state?.authenticated && state.tier ? TIER_LABEL[state.tier] : null;
  return label ? <StatusBadge size="sm" tone="brand" icon={false} aria-label={`Subscription: ${label}`}>{label}</StatusBadge> : null;
}

export function SessionScope() {
  const state = useContext(SessionContext);
  const organization = state?.user?.activeOrgName?.trim();
  const workspace = workspaceLabelFor(state?.user);
  const { locale } = useProductPreferences();
  const zh = locale === "zh-CN";
  const words = (cn: string, en: string) => zh ? cn : en;
  const [open, setOpen] = useState(false);
  if (!state?.authenticated) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <ShellScopeButton
          label={<span className="flex min-w-0 items-baseline gap-xs">
            <span data-scope-name className="shrink-0 max-w-32 truncate text-label text-foreground">{state.user?.activeOrgShortName?.trim() || words("\u7ec4\u7ec7", "Organization")}</span>
            <span data-scope-workspace className="min-w-0 truncate text-body-small font-normal text-muted-foreground">{`\u00b7 ${workspace || words("\u5de5\u4f5c\u7a7a\u95f4\u5f85\u540c\u6b65", "Workspace pending")}`}</span>
          </span>}
          icon="buildings"
          ariaLabel={[organization, workspace].filter(Boolean).join(" / ") || "Workspace"}
          className="product-scope-trigger"
          active={open}
        />
      </PopoverTrigger>
      <ShellPanelContent align="start" className="product-scope-panel" aria-label={zh ? "\u7ec4\u7ec7\u4e0e\u5de5\u4f5c\u7a7a\u95f4" : "Organization and workspace"}>
        <ShellPanelHeader
          lead="icon"
          icon={state.user?.activeOrgType === "personal" ? "user" : "buildings"}
          avatarSrc={state.user?.activeOrgLogo || undefined}
          title={organization || words("\u7ec4\u7ec7\u540d\u79f0\u5f85\u540c\u6b65", "Organization name pending")}
          titleAside={<StatusBadge size="sm" tone="neutral" icon={false}>{state.user?.activeOrgType === "personal" ? words("\u4e2a\u4eba\u79df\u6237", "Personal") : words("\u7ec4\u7ec7\u79df\u6237", "Organization")}</StatusBadge>}
          metaRows={[{ key: "workspace", content: workspace || words("\u5de5\u4f5c\u7a7a\u95f4\u5f85\u540c\u6b65", "Workspace pending") }]}
        />
        <ShellPanelSection title={words("\u8d44\u6e90", "Resources")} divided>
          <ShellPanelRow icon="sparkles" label={words("AI \u70b9\u6570", "AI credits")} description="workspace" value={words("\u5bf9\u63a5\u4e2d", "Not connected")} />
          <ShellPanelRow icon="database" label={words("\u5b58\u50a8\u5bb9\u91cf", "Storage")} description="workspace" value={words("\u5bf9\u63a5\u4e2d", "Not connected")} />
        </ShellPanelSection>
        <ShellPanelSection divided>
          <ShellPanelRow icon="app-grid" href={appCenterUrl} newTab trailingIcon="external-link"
            label={words("\u5e94\u7528\u4e2d\u5fc3", "App center")} description={words("\u8bbf\u95ee\u5168\u90e8\u5e94\u7528", "Browse all applications")} />
          <ShellPanelRow icon="buildings" href={`${consoleUrl.replace(/\/$/, "")}/${locale}/tenant`} newTab trailingIcon="external-link"
            label={words("\u7ec4\u7ec7\u4fe1\u606f", "Organization information")} description={words("\u67e5\u770b\u7ec4\u7ec7\u8d44\u6599\u4e0e\u8ba4\u8bc1", "Organization details and verification")} />
          <ShellPanelRow icon="arrow-left-right" href={`${consoleUrl.replace(/\/$/, "")}/${locale}/workspaces`} newTab
            label={words("\u5207\u6362\u7ec4\u7ec7", "Switch organization")} description={words("\u524d\u5f80\u5e73\u53f0\u9009\u62e9\u7ec4\u7ec7\u53ca\u5176\u5de5\u4f5c\u7a7a\u95f4", "Choose an organization and workspace on the platform")} />
        </ShellPanelSection>
      </ShellPanelContent>
    </Popover>
  );
}

function AccountPreferences() {
  const { locale, width, setLocale, setWidth } = useProductPreferences();
  const { mode, density, fontSize, setMode, setDensity, setFontSize } = useTheme();
  const zh = locale === "zh-CN";
  return (
      <ShellPreferencePanel
        locale={locale}
        locales={productLocales.map(option => option.locale)}
        theme={mode}
        density={density}
        fontSize={fontSize}
        showDensity
        showFontSize
        showContentWidth
        contentWidth={width}
        onContentWidthChange={setWidth}
        onLocaleChange={value => { if (value === "zh-CN" || value === "en-US") setLocale(value); }}
        onThemeChange={setMode}
        onDensityChange={setDensity}
        onFontSizeChange={setFontSize}
        labels={zh ? {
          title: "\u504f\u597d\u8bbe\u7f6e",
          contentWidth: "\u5185\u5bb9\u5bbd\u5ea6",
          contentWidthOptions: { narrow: "\u7a84\u5c4f", default: "\u9ed8\u8ba4", wide: "\u5bbd\u5c4f" },
          locale: "\u8bed\u8a00", theme: "\u4e3b\u9898", density: "\u5bc6\u5ea6", fontSize: "\u5b57\u53f7",
          themeOptions: { system: "\u7cfb\u7edf", light: "\u6d45\u8272", dark: "\u6df1\u8272" },
          densityOptions: { compact: "\u7d27\u51d1", default: "\u9ed8\u8ba4", comfortable: "\u5bbd\u677e" },
          fontSizeOptions: { small: "\u8f83\u5c0f", default: "\u9ed8\u8ba4", large: "\u8f83\u5927" },
        } : { title: "Preferences", locale: "Language", theme: "Theme", density: "Density", fontSize: "Font size" }}
      />

  );
}

export function SessionControl() {
  const state = useContext(SessionContext);
  const zh = useProductPreferences().locale === "zh-CN";
  const signOutForm = useRef<HTMLFormElement>(null);
  if (!state?.authenticated) return null;

  const accountHref = new URL("/account", accountsUrl);
  accountHref.searchParams.set("ui_locales", zh ? "zh-CN" : "en-US");
  return (
    <>
      <form ref={signOutForm} method="post" action="/auth/logout" hidden />
      <ShellUserMenu
        user={{
          displayName: displayNameFor(state.user, zh ? "\u5df2\u767b\u5f55" : "Signed in"),
          avatarSrc: state.user?.picture || undefined,
          uniqueLine: state.user?.phoneNumber || (zh ? "\u624b\u673a\u53f7\u5f85\u540c\u6b65" : "Phone number pending"),
          statusTag: { label: zh ? "\u72b6\u6001\u672a\u77e5" : "Status unknown" },
        }}
        openLabel={zh ? "\u8d26\u53f7\u83dc\u5355" : "Account menu"}
        online={false}
        triggerClassName="product-account-trigger"
        settings={<AccountPreferences />}
        links={[{ key: "account", href: accountHref.toString(), icon: "user", newTab: true, label: zh ? "\u8d26\u53f7\u4e2d\u5fc3" : "Account center" }]}
        actions={[{
          key: "switch-user", icon: "user-switch", label: zh ? "\u5207\u6362\u7528\u6237" : "Switch user",
          onClick: () => window.location.assign(`${gateLoginHref(window.location.pathname + window.location.search)}&switch=1`),
        }, {
          key: "logout", icon: "sign-out", label: zh ? "\u9000\u51fa\u767b\u5f55" : "Sign out",
          danger: true,
          onClick: () => signOutForm.current?.requestSubmit(),
        }]}
      />
    </>
  );
}
