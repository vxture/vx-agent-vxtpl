/**
 * Detail view for a still-authorized work record.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Page
 * @author AI-Generated
 * @date 2026-11-25
 */

import { notFound } from "next/navigation";
import { requireProductPage, type ProductPageQuery } from "../../../../access/require-product-page";
import { ButtonLink } from "../../../../ds";
import { EmptyState, UserIdentityInline, ViewHeader, WorkCard } from "@vxture/design-system";
import { Stack } from "@vxture/design-system/server";
import { DetailPageTemplate } from "../../../../framework/page-templates";
import { productExperience, productRoutes } from "../../../../framework/product-experience";
import { toFrameworkWorkItem } from "../../../../framework/recent-work";
import { readWorkRecord } from "../../../../framework/recent-work.server";

export const dynamic = "force-dynamic";

export default async function WorkRecordPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<ProductPageQuery>;
}) {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) notFound();
  await requireProductPage(`${productRoutes.work}/${id}`, searchParams);
  const result = await readWorkRecord(id);
  if (result.status === "missing") notFound();
  const item = result.status === "ready" ? toFrameworkWorkItem(result.item) : null;

  return (
    <DetailPageTemplate header={<ViewHeader key="header" title="工作记录" action={<ButtonLink variant="ghost" href={productRoutes.work}>全部工作</ButtonLink>} />}>
      {item ? (
        <Stack key="record" gap="lg" className="max-w-content-narrow-lg">
          <WorkCard title={item.title} category={item.kind} description={item.description} openLabel="打开工作记录"
            status={item.status} progress={item.progress} updatedAt={item.updatedAt}
            updatedLabel={new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(item.updatedAt))}
            participants={item.owner ? <UserIdentityInline name={item.owner.name} avatarSrc={item.owner.picture} /> : undefined} />
          {productExperience.example && <div><ButtonLink href={productExperience.example.href}>{productExperience.example.label}</ButtonLink></div>}
        </Stack>
      ) : <EmptyState key="record" variant="inline" icon="clipboard" title="暂时无法读取工作记录" />}
    </DetailPageTemplate>
  );
}
