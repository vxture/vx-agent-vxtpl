import { notFound } from "next/navigation";
import { BRAND } from "@vxtpl/shared/brand";
import { requireProductPage, type ProductPageQuery } from "../../../access/require-product-page";
import { parseRoles, type GovernanceRoleCode } from "../../../auth/lib/claims";
import { workspaceLabelFor } from "../../../auth/lib/display";
import { readWorkspaceSession } from "../../../auth/lib/workspace-session";
import { DetailList, DetailRow, ViewHeader } from "@vxture/design-system";
import { SettingsPageTemplate } from "../../../framework/page-templates";
import { settingsItems, type BuiltInSettingsSection } from "../../../framework/settings-catalog";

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

type DetailRows = readonly (readonly [string, string])[];

const readDetails = {
  product: () => [
    ["\u4ea7\u54c1\u540d\u79f0", BRAND.displayName],
    ["\u9ed8\u8ba4\u8bed\u8a00", new Intl.DisplayNames(["zh-CN"], { type: "language" }).of(BRAND.defaultLocale) ?? BRAND.defaultLocale],
  ],
  async workspace() {
    const session = await readWorkspaceSession();
    const user = session.status === "ready" ? session.user : null;
    const workspace = session.status === "development" ? "\u672c\u5730\u5de5\u4f5c\u7a7a\u95f4" : workspaceLabelFor(user);
    return [
      ["\u79df\u6237", user?.activeOrgName?.trim() || unavailable],
      ["\u5de5\u4f5c\u7a7a\u95f4", workspace || unavailable],
    ];
  },
  async roles() {
    const session = await readWorkspaceSession();
    const roles = parseRoles(session.status === "ready" ? session.user.roles : []);
    return [
      ["\u79df\u6237\u89d2\u8272", describeRoles(roles, "org")],
      ["\u5de5\u4f5c\u7a7a\u95f4\u89d2\u8272", describeRoles(roles, "workspace")],
    ];
  },
} satisfies Record<BuiltInSettingsSection, () => DetailRows | Promise<DetailRows>>;

export default async function SettingsDetail({ params, searchParams }: {
  params: Promise<{ section: string }>;
  searchParams: Promise<ProductPageQuery>;
}) {
  const { section } = await params;
  const item = settingsItems.find(entry => entry.id === section);
  if (!item) notFound();
  await requireProductPage(item.href, searchParams);

  const rows: DetailRows = "rows" in item ? item.rows : await readDetails[item.id]();
  return (
    <SettingsPageTemplate
      header={<ViewHeader title={item.label} icon={item.icon} />}
    >
      <DetailList labelWidth="compact">
        {rows.map(([label, value]) => <DetailRow key={label} label={label}>{value}</DetailRow>)}
      </DetailList>
    </SettingsPageTemplate>
  );
}
