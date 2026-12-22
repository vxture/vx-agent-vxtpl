import { EntryCard, Grid, ViewHeader } from "../../ds";
import { DashboardTemplate } from "../../framework/page-templates";
import { frameworkSamples } from "../../framework/preview-catalog";

export default function FrameworkCatalogue() {
  return (
    <DashboardTemplate header={<ViewHeader title="Platform product frameworks" />}
      entries={<Grid gap="md" className="grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
        {frameworkSamples.map(({ key, title, href, summary, icon }) => (
          <EntryCard key={key} href={href} title={title} description={summary} icon={icon} />
        ))}
      </Grid>}
    />
  );
}
