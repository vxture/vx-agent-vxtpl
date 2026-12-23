"use client";

import { useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BRAND } from "@vxtpl/shared/brand";
import type { Plane, SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import { STANDARD_HEADER_MODE } from "@vxturestudio/app-framework/shell";
import { ProductShellConfigurationProvider, ProductShellPage, productTenantQuotas, useProductTenantPanel, type ProductShellConfiguration } from "@vxturestudio/app-framework/shell/react";
import "@vxturestudio/app-framework/styles/shell.css";
import level1 from "@vxture/design-system/assets/badges/levels/level-01.svg";
import level2 from "@vxture/design-system/assets/badges/levels/level-02.svg";
import level3 from "@vxture/design-system/assets/badges/levels/level-03.svg";
import level4 from "@vxture/design-system/assets/badges/levels/level-04.svg";
import level5 from "@vxture/design-system/assets/badges/levels/level-05.svg";
import { gateLoginHref } from "../access/destination";
import { leaksIdentifier, type DisplayIdentity } from "../auth/lib/display";
import { agentAnimatedSrc, agentStaticSrc } from "../ds";
import { productShellRoute } from "./product-shell-routes";
import "../styles/shell.css";

const consoleOrigin = (process.env.NEXT_PUBLIC_CONSOLE_URL ?? "https://console.vxture.com").replace(/\/$/, "");
const accountBadgeArtwork = [level1, level2, level3, level4, level5];

async function readTenantEntitlement(signal: AbortSignal, scopeKey: string) {
  const response = await fetch("/api/entitlement", { cache: "no-store", signal });
  if (!response.ok) return { tier: null, quotas: productTenantQuotas([]) };
  const { entitlement, gates, scopeKey: responseScope } = await response.json();
  if (responseScope !== scopeKey || gates?.dataAccess !== true || entitlement?.product !== BRAND.productCode) {
    return { tier: null, quotas: productTenantQuotas([]) };
  }
  return {
    tier: typeof entitlement.tier === "string" ? entitlement.tier : null,
    quotas: productTenantQuotas(Array.isArray(entitlement.quota_pools) ? entitlement.quota_pools : []),
  };
}

type Assistant = Pick<ProductShellConfiguration["assistant"], "open" | "onOpenChange">;

export function shellSession(plane: Plane, status: "anonymous" | "loading" | "unavailable"): SessionSnapshot {
  const display = { schemaVersion: 1, status, person: null, scopeKey: null } as const;
  return plane === "customer" ? { ...display, plane, workspace: null } : { ...display, plane };
}

export function ProductApplicationShell({ snapshot, accountUser, sampleAccount, assistant, developerPreview, children }: {
  snapshot: SessionSnapshot;
  accountUser?: DisplayIdentity;
  sampleAccount?: { tier: string | null } | null;
  assistant?: Assistant;
  developerPreview?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const logout = useRef<HTMLFormElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const { plane } = snapshot;
  const customer = plane === "customer";
  const { home, destinations, sections, launcherGroups, activePath, page } = productShellRoute(plane, pathname, developerPreview);
  const workspace = snapshot.plane === "customer" ? snapshot.workspace : null;
  const tenantPanel = useProductTenantPanel({
    scopeKey: customer && workspace && snapshot.status === "authenticated" && !sampleAccount ? snapshot.scopeKey : null,
    appCenterHref: consoleOrigin,
    tenantInfoHref: consoleOrigin + "/tenant",
    activeOrganizationId: accountUser?.activeOrg ?? null,
    activeWorkspaceId: accountUser?.activeWorkspace ?? null,
    readEntitlement: readTenantEntitlement,
  });
  const personal = accountUser?.activeOrgType === "personal";
  const kind = personal ? "personal" : accountUser?.activeOrgType === "organization" || accountUser?.activeOrgType === "team" ? "organization" : undefined;
  const email = accountUser?.email?.trim();
  const uniqueLine = email && !leaksIdentifier(email, accountUser?.sub) ? email : undefined;
  const signIn = (switchUser = false) => {
    const destination = window.location.pathname + window.location.search + window.location.hash;
    window.location.assign(customer
      ? gateLoginHref(destination, switchUser)
      : `/operations/auth/login?returnTo=${encodeURIComponent(destination)}${switchUser ? "&switch=1" : ""}`);
  };
  const signOut = () => logout.current?.requestSubmit();
  const configuration: ProductShellConfiguration = {
    productCode: BRAND.productCode,
    plane,
    snapshot,
    brand: { label: BRAND.displayName, logoSrc: "/logo.svg", home },
    scope: customer
      ? { plane, tenantPanel: sampleAccount ? { ...tenantPanel, tier: sampleAccount.tier } : tenantPanel, ...(kind ? { kind } : {}) }
      : { plane, permissionsHref: "/operations/permissions", integrationHref: "/operations/integration" },
    catalog: destinations,
    launcherGroups,
    onNavigate: href => router.push(href),
    buttons: {},
    locales: ["zh-CN"],
    assistant: { staticSrc: agentStaticSrc, animatedSrc: agentAnimatedSrc, ...assistant },
    account: {
      ...(snapshot.person ? { identity: {
        avatarSrc: accountUser?.picture || undefined,
        uniqueLine: sampleAccount ? "\u672c\u5730\u6837\u4f8b \u00b7 \u4ec5\u4f9b\u9884\u89c8" : uniqueLine ?? (customer ? "\u90ae\u7bb1\u672a\u63d0\u4f9b" : "\u5458\u5de5\u8d26\u53f7"),
      } } : {}),
      badges: accountBadgeArtwork.map((art, index) => ({
        key: "level-" + (index + 1), src: art.src,
        label: sampleAccount
          ? "\u6837\u4f8b\u5fbd\u7ae0 " + (index + 1) + " \u00b7 " + (index < 4 ? "\u5df2\u70b9\u4eae" : "\u672a\u70b9\u4eae")
          : "\u5fbd\u7ae0 " + (index + 1) + " \u00b7 \u6682\u65e0\u72b6\u6001",
        earned: Boolean(sampleAccount && index < 4),
      })),
      centerHref: customer ? "https://accounts.vxture.com/account" : "https://accounts.vxture.com/workforce/account",
      onSignIn: () => signIn(),
      onSignOut: signOut,
      onSwitchUser: () => signIn(true),
    },
  };

  return (
    <ProductShellConfigurationProvider configuration={configuration}>
      <ProductShellPage page={page} activePath={activePath}
        mode={{
          ...STANDARD_HEADER_MODE,
          visible: { ...STANDARD_HEADER_MODE.visible, G5: false, G7: !!assistant },
        }}
        sidebar={page.shell === "workspace" ? { sections, collapsed, onToggle: () => setCollapsed(value => !value) } : undefined}
        onAction={() => {}}>
        <form ref={logout} hidden method="post" action={customer ? "/auth/logout" : "/operations/auth/logout"} />
        {children}
      </ProductShellPage>
    </ProductShellConfigurationProvider>
  );
}
