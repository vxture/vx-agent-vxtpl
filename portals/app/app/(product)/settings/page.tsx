import { BRAND } from "@vxtpl/shared/brand";
import { requireProductPage, type ProductPageQuery } from "../../access/require-product-page";
import { workspaceLabelFor } from "../../auth/lib/display";
import { readWorkspaceSession } from "../../auth/lib/workspace-session";
import { DetailList, DetailRow, Section, ViewHeader } from "../../ds";
import { SettingsPageTemplate } from "../../framework/page-templates";
import { productRoutes } from "../../framework/product-experience";

export const dynamic = "force-dynamic";

export default async function WorkspaceSettingsPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.settings, searchParams);
  const productInfo = (await searchParams).section === "product";
  const navigationGroups = [
    {
      label: "\u5de5\u4f5c\u7a7a\u95f4",
      items: [{ label: "\u5f53\u524d\u7a7a\u95f4", href: productRoutes.settings, active: !productInfo }],
    },
    {
      label: "\u4ea7\u54c1",
      items: [{ label: "\u4ea7\u54c1\u4fe1\u606f", href: productRoutes.settings + "?section=product", active: productInfo }],
    },
  ];
  let content;
  if (productInfo) {
    content = <Section title={"\u4ea7\u54c1\u4fe1\u606f"}>
      <DetailList labelWidth="compact">
        <DetailRow label={"\u4ea7\u54c1\u540d\u79f0"}>{BRAND.displayName}</DetailRow>
        <DetailRow label={"\u9ed8\u8ba4\u8bed\u8a00"}>{BRAND.defaultLocale === "en" ? "English" : BRAND.defaultLocale}</DetailRow>
      </DetailList>
    </Section>;
  } else {
    const session = await readWorkspaceSession();
    const workspace = session.status === "ready" ? workspaceLabelFor(session.user) : "\u672c\u5730\u5de5\u4f5c\u7a7a\u95f4";
    content = <Section title={"\u5f53\u524d\u7a7a\u95f4"}>
      <DetailList labelWidth="compact">
        <DetailRow label={"\u5de5\u4f5c\u7a7a\u95f4"}>{workspace || "\u672a\u547d\u540d\u5de5\u4f5c\u7a7a\u95f4"}</DetailRow>
      </DetailList>
    </Section>;
  }

  return (
    <SettingsPageTemplate
      header={<ViewHeader title={"\u7cfb\u7edf\u914d\u7f6e"} />}
      navigationLabel={"\u7cfb\u7edf\u914d\u7f6e\u5bfc\u822a"}
      navigationGroups={navigationGroups}
    >
      {content}
    </SettingsPageTemplate>
  );
}
