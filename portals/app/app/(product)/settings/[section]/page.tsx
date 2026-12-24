import { notFound } from "next/navigation";
import { BRAND } from "@vxtpl/shared/brand";
import { requireProductPage, type ProductPageQuery } from "../../../access/require-product-page";
import { parseRoles, type GovernanceRoleCode } from "../../../auth/lib/claims";
import { workspaceLabelFor } from "../../../auth/lib/display";
import { readWorkspaceSession } from "../../../auth/lib/workspace-session";
import { ButtonLink, DetailList, DetailRow, ViewHeader } from "../../../ds";
import { DetailPageTemplate } from "../../../framework/page-templates";
import { productRoutes } from "../../../framework/product-experience";
import { settingsHref, settingsItems, settingsOverviewLabel, type SettingsSection } from "../../../framework/settings-catalog";
import { LEADERBOARD_SIZE, QUALIFY_MS } from "../../../game/rules";

const roleLabels: Record<GovernanceRoleCode, string> = {
  owner: "\u6240\u6709\u8005",
  manager: "\u7ba1\u7406\u5458",
  member: "\u6210\u5458",
  readonly: "\u53ea\u8bfb\u6210\u5458",
  guest: "\u8bbf\u5ba2",
};

const unavailable = "\u6682\u65e0\u6570\u636e";

function describeRoles(roles: ReturnType<typeof parseRoles>, scope: "org" | "workspace") {
  const labels = new Set<string>();
  for (const { scope: roleScope, role } of roles) {
    if (roleScope === scope && Object.hasOwn(roleLabels, role)) {
      labels.add(roleLabels[role as GovernanceRoleCode]);
    }
  }
  return [...labels].join("\u3001") || unavailable;
}

async function settingsDetails(section: SettingsSection): Promise<readonly (readonly [string, string])[]> {
  if (section === "product") {
    return [
      ["\u4ea7\u54c1\u540d\u79f0", BRAND.displayName],
      ["\u9ed8\u8ba4\u8bed\u8a00", new Intl.DisplayNames(["zh-CN"], { type: "language" }).of(BRAND.defaultLocale) ?? BRAND.defaultLocale],
    ];
  }

  if (section === "challenge") {
    return [
      ["\u8fbe\u6807\u65f6\u957f", `${QUALIFY_MS / 1000} \u79d2`],
      ["\u6392\u884c\u699c\u540d\u989d", `\u524d ${LEADERBOARD_SIZE} \u540d`],
    ];
  }

  const session = await readWorkspaceSession();
  const user = session.status === "ready" ? session.user : null;
  if (section === "workspace") {
    const workspace = session.status === "development" ? "\u672c\u5730\u5de5\u4f5c\u7a7a\u95f4" : workspaceLabelFor(user);
    return [
      ["\u79df\u6237", user?.activeOrgName?.trim() || unavailable],
      ["\u5de5\u4f5c\u7a7a\u95f4", workspace || unavailable],
    ];
  }

  const roles = parseRoles(user?.roles ?? []);
  return [
    ["\u79df\u6237\u89d2\u8272", describeRoles(roles, "org")],
    ["\u5de5\u4f5c\u7a7a\u95f4\u89d2\u8272", describeRoles(roles, "workspace")],
  ];
}

export default async function SettingsDetail({ params, searchParams }: {
  params: Promise<{ section: string }>;
  searchParams: Promise<ProductPageQuery>;
}) {
  const { section } = await params;
  const item = settingsItems.find(entry => entry.id === section);
  if (!item) notFound();
  await requireProductPage(settingsHref(item.id), searchParams);

  const rows = await settingsDetails(item.id);
  return (
    <DetailPageTemplate header={<ViewHeader title={item.label} action={
      <ButtonLink href={productRoutes.settings} variant="outline" size="sm">{settingsOverviewLabel}</ButtonLink>
    } />}>
      <DetailList labelWidth="compact">
        {rows.map(([label, value]) => <DetailRow key={label} label={label}>{value}</DetailRow>)}
      </DetailList>
    </DetailPageTemplate>
  );
}
