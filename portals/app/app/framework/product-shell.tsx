"use client";

import { useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BRAND } from "@vxtpl/shared/brand";
import type { Plane, SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import { STANDARD_HEADER_MODE } from "@vxturestudio/app-framework/shell";
import { ProductShellConfigurationProvider, ProductShellPage, type ProductShellConfiguration } from "@vxturestudio/app-framework/shell/react";
import "@vxturestudio/app-framework/styles/shell.css";
import { gateLoginHref } from "../access/destination";
import { leaksIdentifier, type DisplayIdentity } from "../auth/lib/display";
import { agentAnimatedSrc, agentStaticSrc } from "../ds";
import { productShellRoute } from "./product-shell-routes";
import "../styles/shell.css";

type Assistant = Pick<ProductShellConfiguration["assistant"], "open" | "onOpenChange">;

export function shellSession(plane: Plane, status: "anonymous" | "loading" | "unavailable"): SessionSnapshot {
  const display = { schemaVersion: 1, status, person: null, scopeKey: null } as const;
  return plane === "customer" ? { ...display, plane, workspace: null } : { ...display, plane };
}

export function ProductApplicationShell({ snapshot, accountUser, assistant, developerPreview, children }: {
  snapshot: SessionSnapshot;
  accountUser?: DisplayIdentity;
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
  const organization = workspace?.organizationName ?? "";
  const workspaceName = workspace?.workspaceName ?? "";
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
      label: workspace?.organizationShortName ?? organization,
      title: organization || workspaceName,
      detail: workspaceName,
      rows: organization && workspaceName ? [{ id: "workspace", label: "工作空间", value: workspaceName }] : [],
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
        uniqueLine,
      } : undefined,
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
