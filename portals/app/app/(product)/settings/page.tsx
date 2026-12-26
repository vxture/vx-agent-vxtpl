import { redirect } from "next/navigation";
import { requireProductPage, type ProductPageQuery } from "../../access/require-product-page";
import { EntryCard, Grid, Section, Stack, ViewHeader } from "../../ds";
import { SettingsPageTemplate } from "../../framework/page-templates";
import { productRoutes } from "../../framework/product-experience";
import { settingsGroups, settingsHref, settingsNavigation, settingsNavigationLabel, settingsTitle } from "../../framework/settings-catalog";

export default async function SettingsOverview({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.settings, searchParams);

  if ((await searchParams).section === "product") redirect(settingsHref("product"));

  return (
    <SettingsPageTemplate
      header={<ViewHeader title={settingsTitle} />}
      navigationLabel={settingsNavigationLabel}
      navigationGroups={settingsNavigation()}
    >
      <Stack gap="lg">
        {settingsGroups.map(group => (
          <Section key={group.id} title={group.label}>
            <Grid gap="md" className="grid-cols-1 sm:grid-cols-2">
              {group.items.map(item => (
                <EntryCard key={item.id} href={settingsHref(item.id)} title={item.label}
                  description={item.description} icon={item.icon} />
              ))}
            </Grid>
          </Section>
        ))}
      </Stack>
    </SettingsPageTemplate>
  );
}