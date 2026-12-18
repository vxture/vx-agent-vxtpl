/**
 * Detail view for a still-authorized work record.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Page
 * @author AI-Generated
 * @date 2026-11-25
 */

import { notFound } from "next/navigation";
import { Button } from "../../../../ds";
import { BusinessPageHeader } from "../../../../framework/business-page-header";
import { ProductContent } from "../../../../framework/product-content";
import { productExperience, productRoutes } from "../../../../framework/product-experience";
import { RecentWorkCard } from "../../../../framework/recent-work-card";
import { readWorkRecord } from "../../../../framework/recent-work.server";
import { LocalSampleNotice } from "../../../../framework/local-sample-notice";

export const dynamic = "force-dynamic";

export default async function WorkRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) notFound();
  const result = await readWorkRecord(id);
  if (result.status === "missing") notFound();

  return (
    <ProductContent layout="business" lang="zh-CN">
      <LocalSampleNotice active={result.displaySample} pathname={productRoutes.work} />
      <BusinessPageHeader
        icon="file-text"
        title={result.status === "ready" ? result.item.title : "\u5de5\u4f5c\u8bb0\u5f55"}
        parent={{ href: productRoutes.work, label: "\u5168\u90e8\u5de5\u4f5c" }}
        navigationLabel={"\u9762\u5305\u5c51"}
        backLabel={"\u8fd4\u56de\u5168\u90e8\u5de5\u4f5c"}
      />
      {result.status === "ready" ? (
        <div className="workspace-work-detail">
          <RecentWorkCard item={result.item} showLink={false} />
          {productExperience.example && <div className="workspace-work-paging"><Button asChild><a href={productExperience.example.href}>{productExperience.example.label}</a></Button></div>}
        </div>
      ) : <p className="workspace-work-state">{"\u6682\u65f6\u65e0\u6cd5\u8bfb\u53d6\u5de5\u4f5c\u8bb0\u5f55"}</p>}
    </ProductContent>
  );
}
