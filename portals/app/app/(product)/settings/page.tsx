import { redirect } from "next/navigation";
import { requireProductPage, type ProductPageQuery } from "../../access/require-product-page";
import { ViewHeader } from "../../ds";
import { SettingsPageTemplate } from "../../framework/page-templates";
import { productRoutes } from "../../framework/product-experience";
import { settingsHref, settingsOverviewItems, settingsTitle } from "../../framework/settings-catalog";

export default async function SettingsOverview({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.settings, searchParams);

  if ((await searchParams).section === "product") redirect(settingsHref("product"));

  return (
    <SettingsPageTemplate
      header={<ViewHeader title={settingsTitle} icon="settings" />}
      overviewItems={settingsOverviewItems}
    />
  );
}
