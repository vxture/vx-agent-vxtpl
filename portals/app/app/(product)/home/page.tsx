/**
 * Server-rendered workspace home and its authorized overview.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Page
 * @author AI-Generated
 * @date 2026-11-28
 */

import { BRAND } from "@vxtpl/shared/brand";
import { Button, EmptyState, Icon, SectionHeader } from "../../ds";
import { gateLoginHref } from "../../access/destination";
import { ProductContent } from "../../framework/product-content";
import { productRoutes } from "../../framework/product-experience";
import { RecentWorkCard } from "../../framework/recent-work-card";
import { HOME_WORK_LIMIT } from "../../framework/recent-work";
import { readRecentWork } from "../../framework/recent-work.server";
import { WorkspaceHeadline } from "../../framework/workspace-headline";
import { WorkspaceWatch } from "../../framework/workspace-watch";
import { LocalSampleNotice } from "../../framework/local-sample-notice";
import { displayMonitoring } from "../../framework/local-display-samples";
import "../../framework/workspace-home.css";

export const dynamic = "force-dynamic";

export default async function WorkspaceHome({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const { sample } = await searchParams;
  const work = await readRecentWork(HOME_WORK_LIMIT, 0, sample);
  const items = work.status === "ready" ? work.items : undefined;
  const latest = items?.[0];
  const pendingWork = items?.flatMap((item) => item.progress && item.progress.percent < 100
    ? [{ id: item.id, title: item.title, detail: item.progress.label }] : []);
  const historyLabel = {
    ready: "\u5f53\u524d\u5de5\u4f5c\u7a7a\u95f4\u7684\u8fd1\u671f\u8bb0\u5f55",
    anonymous: "\u767b\u5f55\u540e\u67e5\u770b\u5de5\u4f5c\u8bb0\u5f55",
    locked: "\u5f53\u524d\u5de5\u4f5c\u7a7a\u95f4\u672a\u5f00\u653e\u5386\u53f2\u8bb0\u5f55",
    unavailable: "\u5de5\u4f5c\u8bb0\u5f55\u6682\u4e0d\u53ef\u7528",
  }[work.status];

  return (
    <ProductContent className="workspace-overview" lang="zh-CN">
      <LocalSampleNotice active={work.displaySample} pathname={productRoutes.home} />
      <header className="workspace-overview-hero">
        <div className="workspace-overview-copy">
          <p className="workspace-overview-brand"><Icon name="sparkles" size="md" aria-hidden="true" />{BRAND.displayName}</p>
          <div className="workspace-overview-heading">
            <WorkspaceHeadline />
            <p className="workspace-overview-description">{"\u7ee7\u7eed\u624b\u5934\u7684\u5de5\u4f5c\uff0c\u6216\u4ece\u4e00\u4e2a\u65b0\u5bf9\u8bdd\u5f00\u59cb\u3002"}</p>
          </div>
          <div className="product-workspace-actions">
            <Button asChild size="xl">
              <a href={work.status === "anonymous" ? gateLoginHref(productRoutes.home) : productRoutes.work}>
                {work.status === "anonymous" ? "\u767b\u5f55" : "\u8fdb\u5165\u6211\u7684\u5de5\u4f5c"} <Icon name="arrow-right" size="sm" aria-hidden="true" />
              </a>
            </Button>
            {latest ? <Button variant="outline" size="xl" asChild>
              <a href={productRoutes.work + "/" + encodeURIComponent(latest.id)}>{"\u7ee7\u7eed\u4e0a\u6b21\u5de5\u4f5c"}</a>
            </Button> : <Button variant="outline" size="xl" asChild>
              <a href={productRoutes.chat}><Icon name="sparkles" size="sm" aria-hidden="true" />{"\u5f00\u59cb\u5bf9\u8bdd"}</a>
            </Button>}
          </div>

        </div>
      </header>

      <section className="workspace-summary" aria-labelledby="workspace-summary-title">
        <SectionHeader level={2} className="workspace-section-title" divider={false}
          title={<span id="workspace-summary-title">{"\u5de5\u4f5c\u4e00\u89c8"}</span>} description={historyLabel} />
        <dl className="workspace-summary-metrics">
          <div><dt>{"\u5df2\u8bfb\u53d6\u8bb0\u5f55"}</dt><dd>{items?.length ?? "\u2014"}</dd></div>
          <div><dt>{"\u672c\u9875\u5f85\u66f4\u65b0"}</dt><dd>{pendingWork?.length ?? "\u2014"}</dd></div>
          <div><dt>{"\u53ef\u67e5\u9605\u5386\u53f2"}</dt><dd className="workspace-summary-status">{work.status === "ready" ? (work.more ? "\u8fd8\u6709\u8bb0\u5f55" : "\u5df2\u8bfb\u53d6") : "\u2014"}</dd></div>
        </dl>
      </section>

      <section className="workspace-work-section" aria-labelledby="workspace-recent-title">
        <SectionHeader level={2} className="workspace-section-title" divider={false}
          title={<span id="workspace-recent-title">{"\u6700\u8fd1\u5de5\u4f5c"}</span>} description={items?.length ? "\u6309\u66f4\u65b0\u65f6\u95f4\u6392\u5e8f" : undefined}
          action={items?.length ? <Button size="default" variant="ghost" asChild><a href={productRoutes.work}>{"\u5168\u90e8\u5de5\u4f5c"}</a></Button> : undefined}
        />
        {items?.length ? (
          <div className="workspace-work-grid" data-overview>
            {items.map((item) => <RecentWorkCard key={item.id} item={item} />)}
          </div>
        ) : (
          <EmptyState
            data-work-state={work.status === "ready" ? "empty" : work.status}
            icon={work.status === "ready" ? "folder" : work.status === "unavailable" ? "warning" : "lock"}
            title={work.status === "ready" ? "\u6682\u65e0\u6700\u8fd1\u5de5\u4f5c" : historyLabel}
            description={work.status === "ready"
              ? "\u5f00\u59cb\u4e00\u9879\u5de5\u4f5c\u540e\uff0c\u53ef\u5728\u8fd9\u91cc\u7ee7\u7eed\u3002"
              : work.status === "locked"
                ? "\u5386\u53f2\u8bb0\u5f55\u7684\u53ef\u89c1\u8303\u56f4\u7531\u5f53\u524d\u5de5\u4f5c\u7a7a\u95f4\u7684\u4ea7\u54c1\u6743\u76ca\u51b3\u5b9a\u3002"
                : work.status === "unavailable" ? "\u6682\u65f6\u65e0\u6cd5\u8bfb\u53d6\u8bb0\u5f55\uff0c\u8bf7\u91cd\u65b0\u68c0\u67e5\u3002"
                  : "\u767b\u5f55\u540e\u67e5\u770b\u5f53\u524d\u5de5\u4f5c\u7a7a\u95f4\u7684\u8bb0\u5f55\u3002"}
            action={work.status === "unavailable" ? <Button asChild variant="outline" size="default"><a href={productRoutes.home}>{"\u91cd\u65b0\u68c0\u67e5"}</a></Button>
              : work.status === "anonymous" ? <Button asChild size="default"><a href={gateLoginHref(productRoutes.home)}>{"\u767b\u5f55"}</a></Button> : undefined}
          />
        )}
      </section>
      {work.status !== "anonymous" && <WorkspaceWatch key={sample ?? "auto"} pendingWork={pendingWork} sampleSnapshot={work.displaySample ? displayMonitoring() : undefined} />}
    </ProductContent>
  );
}
