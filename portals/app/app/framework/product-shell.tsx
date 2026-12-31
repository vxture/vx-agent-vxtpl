"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BRAND } from "@vxtpl/shared/brand";
import type { Plane, SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import { STANDARD_HEADER_MODE, type HeaderMode } from "@vxturestudio/app-framework/shell";
import { ProductShellConfigurationProvider, ProductShellPage, useProductTenantPanel, type ProductShellConfiguration, type ProductTenantEntitlement } from "@vxturestudio/app-framework/shell/react";
import "@vxturestudio/app-framework/styles/shell.css";
import sampleGrowthBadge from "@vxture/design-system/assets/badges/levels/level-04.svg";
import { leaksIdentifier, type DisplayIdentity } from "../auth/lib/display";
import { agentAnimatedSrc, agentStaticSrc } from "@vxture/design-system";
import { operationsPaths } from "../operations/catalog";
import type { LauncherRecommendations } from "../operations/launcher-settings";
import { productShellRoute } from "./product-shell-routes";
import { ProductHeaderDetailsContext, type HeaderDetails } from "./product-header-details";
import { customerNavigation, productRoutes, workforceNavigation } from "./product-experience";

const consoleOrigin = (process.env.NEXT_PUBLIC_CONSOLE_URL ?? "https://console.vxture.com").replace(/\/$/, "");
const appCenterHref = "https://ruyin.work/apps";

const unavailableQuotas = { aiCredits: null, storageBytes: null };
const contextRegion: NonNullable<HeaderMode["region"]> = {
  from: "G4", to: "G4", componentKey: "work-context", overflow: "horizontal-scroll",
};

async function readTenantEntitlement(signal: AbortSignal, scopeKey: string): Promise<ProductTenantEntitlement> {
  const response = await fetch("/api/entitlement", { cache: "no-store", signal });
  if (!response.ok) return { tier: null, quotas: unavailableQuotas };
  const { entitlement, gates, workspaceQuotas, scopeKey: responseScope } = await response.json();
  if (responseScope !== scopeKey || gates?.dataAccess !== true || entitlement?.product !== BRAND.productCode) {
    return { tier: null, quotas: unavailableQuotas };
  }
  return {
    tier: typeof entitlement.tier === "string" ? entitlement.tier : null,
    quotas: workspaceQuotas ?? unavailableQuotas,
  };
}

type Assistant = Pick<ProductShellConfiguration["assistant"], "open" | "onOpenChange">;
export type ShellTier = { scopeKey: string; tier: string | null };

export function shellSession(plane: Plane, status: "anonymous" | "loading" | "unavailable"): SessionSnapshot {
  const display = { schemaVersion: 1, status, person: null, scopeKey: null } as const;
  return plane === "customer" ? { ...display, plane, workspace: null } : { ...display, plane };
}

export function ProductApplicationShell({ snapshot, accountUser, sampleAccount, initialTier, assistant, developerPreview, recommendation, children }: {
  snapshot: SessionSnapshot;
  accountUser?: DisplayIdentity;
  sampleAccount?: { tier: string | null } | null;
  initialTier?: ShellTier;
  assistant?: Assistant;
  developerPreview?: boolean;
  recommendation?: LauncherRecommendations;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [settingsCollapsed, setSettingsCollapsed] = useState(false);
  const [headerDetails, setHeaderDetails] = useState<HeaderDetails | null>(null);
  const { plane } = snapshot;
  const customer = plane === "customer";
  const route = productShellRoute(plane, pathname, developerPreview, recommendation);
  const { home, destinations, launcherShortcuts, launcherGroups, activePath, page, sectionLabel } = route;
  const showTenantScope = customer && pathname === home;
  const workContext = customer && !showTenantScope ? sectionLabel : undefined;
  const details = headerDetails?.pathname === pathname ? headerDetails.labels : [];
  const sidebar = "sidebar" in route ? route.sidebar : undefined;
  const hasSettingsSidebar = sidebar?.id === "settings";
  useEffect(() => {
    if (!hasSettingsSidebar) return;
    const viewport = window.matchMedia("(max-width: 767px)");
    const sync = () => setSettingsCollapsed(viewport.matches);
    sync();
    viewport.addEventListener("change", sync);
    return () => viewport.removeEventListener("change", sync);
  }, [hasSettingsSidebar]);
  const workspace = snapshot.plane === "customer" ? snapshot.workspace : null;
  const tenantPanel = useProductTenantPanel({
    scopeKey: showTenantScope && workspace && snapshot.status === "authenticated" && !sampleAccount ? snapshot.scopeKey : null,
    appCenterHref,
    tenantInfoHref: consoleOrigin + "/tenant",
    activeOrganizationId: accountUser?.activeOrg ?? null,
    activeWorkspaceId: accountUser?.activeWorkspace ?? null,
    readEntitlement: readTenantEntitlement,
  });
  const switcher = tenantPanel.switcher;
  const activeGroup = switcher.state === "ready" ? switcher.groups.find(group =>
    group.key === accountUser?.activeOrg && group.options.some(option => option.key === switcher.activeKey),
  ) : undefined;
  const shellSnapshot: SessionSnapshot = snapshot.plane === "customer" && snapshot.workspace && activeGroup?.shortName
    ? { ...snapshot, workspace: { ...snapshot.workspace, organizationShortName: activeGroup.shortName } }
    : snapshot;
  const currentTier = initialTier && initialTier.scopeKey === snapshot.scopeKey ? initialTier.tier : null;
  const personal = accountUser?.activeOrgType === "personal";
  const kind = personal ? "personal" : accountUser?.activeOrgType === "organization" || accountUser?.activeOrgType === "team" ? "organization" : undefined;
  const email = accountUser?.email?.trim();
  const uniqueLine = email && !leaksIdentifier(email, accountUser?.sub) ? email : undefined;
  const verified = accountUser?.realNameVerified;
  const verificationLabel = typeof verified === "boolean"
    ? verified ? "\u5df2\u5b9e\u540d\u8ba4\u8bc1" : "\u672a\u5b9e\u540d\u8ba4\u8bc1"
    : "\u8ba4\u8bc1\u672a\u77e5";
  const signIn = (switchUser = false) => {
    const destination = window.location.pathname + window.location.search + window.location.hash;
    window.location.assign((customer ? customerNavigation : workforceNavigation).signInHref(destination, switchUser));
  };
  const configuration: ProductShellConfiguration = {
    productCode: BRAND.productCode,
    plane,
    snapshot: shellSnapshot,
    brand: { label: BRAND.displayName, logoSrc: "/logo.svg", home },
    scope: customer
      ? { plane, tenantPanel: { ...tenantPanel, tier: sampleAccount ? sampleAccount.tier : tenantPanel.tier ?? currentTier }, ...(kind ? { kind } : {}) }
      : { plane, helpHref: operationsPaths.help },
    catalog: destinations,
    launcherShortcuts,
    launcherGroups,
    onNavigate: href => router.push(href),
    buttons: {},
    ...(customer ? { settingsHref: productRoutes.settings } : {}),
    locales: customer ? ["zh-CN"] : ["zh-CN", "en-US"],
    assistant: { staticSrc: agentStaticSrc, animatedSrc: agentAnimatedSrc, ...assistant },
    account: {
      ...(customer && snapshot.person ? { identity: {
        avatarSrc: accountUser?.picture || undefined,
        uniqueLine: sampleAccount ? "\u672c\u5730\u6837\u4f8b \u00b7 \u4ec5\u4f9b\u9884\u89c8" : uniqueLine ?? "\u90ae\u7bb1\u672a\u63d0\u4f9b",
        ...(!sampleAccount && snapshot.status === "authenticated" && verified !== undefined ? { statusTag: {
          label: verificationLabel, verified: verified === true,
        } } : {}),
      } } : {}),
      ...(sampleAccount ? { badges: [{ key: "growth", src: sampleGrowthBadge.src, label: "\u6210\u957f\u7b49\u7ea7 4" }] } : {}),
      centerHref: customer ? "https://accounts.vxture.com/account" : "https://accounts.vxture.com/workforce/account",
      onSignIn: () => signIn(),
      logout: sampleAccount ? "disabled" : "standard",
      onSwitchUser: () => signIn(true),
    },
  };

  return (
    <ProductShellConfigurationProvider configuration={configuration}>
      <ProductShellPage page={page} activePath={activePath}
        mode={{
          ...STANDARD_HEADER_MODE,
          visible: { ...STANDARD_HEADER_MODE.visible, G4: showTenantScope, G5: false, G7: !!assistant },
          ...(workContext ? { region: contextRegion, searchConflict: "replace-region-preserve-state" as const } : {}),
        }}
        region={workContext && <div className="vx-work-context flex min-w-0 items-center gap-xs text-body-small" role="group" aria-label={"\u5f53\u524d\u677f\u5757"}>
          <span className="min-w-0 max-w-full shrink-0 truncate text-body-default font-medium text-muted-foreground" title={workContext}>{workContext}</span>
          {details.map((label, index) => <span key={`${index}:${label}`} className="flex min-w-0 items-center gap-xs text-muted-foreground">
            <span aria-hidden="true">/</span><span className="min-w-0 truncate" title={label}>{label}</span>
          </span>)}
        </div>}
        sidebar={sidebar ? {
          ...sidebar,
          hideOnMobile: !hasSettingsSidebar,
          collapsed: hasSettingsSidebar ? settingsCollapsed : collapsed,
          onToggle: () => (hasSettingsSidebar ? setSettingsCollapsed : setCollapsed)(value => !value),
          linkComponent: Link,
        } : undefined}
        onAction={() => {}}>
        <ProductHeaderDetailsContext.Provider value={setHeaderDetails}>{children}</ProductHeaderDetailsContext.Provider>
      </ProductShellPage>
    </ProductShellConfigurationProvider>
  );
}
