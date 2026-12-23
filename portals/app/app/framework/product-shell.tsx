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
import { agentAnimatedSrc, agentStaticSrc, ShellPanelSlots } from "../ds";
import { productShellRoute } from "./product-shell-routes";
import "../styles/shell.css";

const consoleOrigin = (process.env.NEXT_PUBLIC_CONSOLE_URL ?? "https://console.vxture.com").replace(/\/$/, "");
const accountBadgeArtwork = [level1, level2, level3, level4, level5];

async function readTenantQuotas(signal: AbortSignal, scopeKey: string) {
  const response = await fetch("/api/entitlement", { cache: "no-store", signal });
  if (!response.ok) return productTenantQuotas([]);
  const { entitlement, gates, scopeKey: responseScope } = await response.json();
  return productTenantQuotas(responseScope === scopeKey && gates?.dataAccess === true && Array.isArray(entitlement?.quota_pools) ? entitlement.quota_pools : []);
}

type Assistant = Pick<ProductShellConfiguration["assistant"], "open" | "onOpenChange">;

export function shellSession(plane: Plane, status: "anonymous" | "loading" | "unavailable"): SessionSnapshot {
  const display = { schemaVersion: 1, status, person: null, scopeKey: null } as const;
  return plane === "customer" ? { ...display, plane, workspace: null } : { ...display, plane };
}

export function ProductApplicationShell({ snapshot, accountUser, sampleAccount, assistant, developerPreview, children }: {
  snapshot: SessionSnapshot;
  accountUser?: DisplayIdentity;
  sampleAccount?: boolean;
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
  const { home, destinations, sections, launcherGroups, activePath, activeDestinationPath, page } = productShellRoute(plane, pathname, developerPreview);
  const activeDestination = destinations.find(destination => destination.href === activeDestinationPath);
  const workspace = snapshot.plane === "customer" ? snapshot.workspace : null;
  const tenantPanel = useProductTenantPanel({
    scopeKey: customer && workspace && snapshot.status === "authenticated" && !sampleAccount ? snapshot.scopeKey : null,
    appCenterHref: consoleOrigin,
    tenantInfoHref: consoleOrigin + "/tenant",
    activeOrganizationId: accountUser?.activeOrg ?? null,
    activeWorkspaceId: accountUser?.activeWorkspace ?? null,
    defaultWorkspaceLabel: "\u9ed8\u8ba4\u5de5\u4f5c\u533a",
    readQuotas: readTenantQuotas,
  });
  const organization = workspace?.organizationName ?? "";
  const workspaceName = workspace?.workspaceName ?? "";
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
    scope: {
      plane,
      kind,
      label: workspace?.organizationShortName || (personal ? "\u4e2a\u4eba" : "\u7ec4\u7ec7"),
      title: organization || (personal ? "\u4e2a\u4eba\u7ec4\u7ec7" : "\u7ec4\u7ec7\u540d\u79f0\u5f85\u540c\u6b65"),
      detail: workspaceName || "\u5de5\u4f5c\u7a7a\u95f4\u5f85\u540c\u6b65",
      rows: [],
      ...(customer ? { tenantPanel } : {}),
    },
    catalog: destinations,
    launcherGroups: launcherGroups.map(group => ({
      ...group,
      items: group.items.map(item => ({ ...item, active: item.key === activeDestination?.id })),
    })),
    onNavigate: href => router.push(href),
    buttons: {},
    locales: ["zh-CN"],
    assistant: { staticSrc: agentStaticSrc, animatedSrc: agentAnimatedSrc, ...assistant },
    account: {
      user: snapshot.person ? {
        displayName: snapshot.person.displayName,
        avatarSrc: accountUser?.picture || undefined,
        uniqueLine: sampleAccount ? "本地样例 · 仅供预览" : uniqueLine ?? (customer ? "邮箱未提供" : "员工账号"),
      } : undefined,
      extras: snapshot.person ? <ShellPanelSlots
        label={sampleAccount ? "样例账号徽章" : "账号徽章"}
        capacity={5}
        slots={accountBadgeArtwork.map((art, index) => ({
          key: `level-${index + 1}`,
          src: art.src,
          label: sampleAccount ? `样例徽章 ${index + 1} · ${index < 4 ? "已点亮" : "未点亮"}` : `徽章 ${index + 1} · 暂无状态`,
          earned: Boolean(sampleAccount && index < 4),
        }))}
      /> : undefined,
      links: [{
        key: "account-center",
        label: "账号中心",
        href: customer ? "https://accounts.vxture.com/account" : "https://accounts.vxture.com/workforce/account",
        icon: "user-circle",
      }],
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
          visible: { ...STANDARD_HEADER_MODE.visible, G4: customer && !!(organization || workspaceName), G5: false, G7: !!assistant },
        }}
        sidebar={page.shell === "workspace" ? { sections, collapsed, onToggle: () => setCollapsed(value => !value) } : undefined}
        onAction={() => {}}>
        <form ref={logout} hidden method="post" action={customer ? "/auth/logout" : "/operations/auth/logout"} />
        {children}
      </ProductShellPage>
    </ProductShellConfigurationProvider>
  );
}
