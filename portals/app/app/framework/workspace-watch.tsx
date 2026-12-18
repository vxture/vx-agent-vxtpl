/**
 * Workspace watch cards with a refresh-on-demand monitoring snapshot.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Component
 * @author AI-Generated
 * @date 2026-11-28
 */

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Icon, SectionHeader, StatusBadge } from "../ds";
import type { Check } from "../platform-demo/types";
import { monitoringStatus, type HomeMonitoring } from "./home-monitoring";
import { productRoutes } from "./product-experience";
import { CollectionCardFooter } from "./collection-card-footer";

const stateLabels = {
  verified: { label: "\u5df2\u6838\u9a8c", tone: "success" },
  waiting: { label: "\u5f85\u6838\u9a8c", tone: "neutral" },
  blocked: { label: "\u53d7\u9650", tone: "warning" },
  unavailable: { label: "\u6682\u4e0d\u53ef\u7528", tone: "warning" },
} as const;

function WatchStatus({ state }: { state: Check["state"] }) {
  const { tone, label } = stateLabels[state];
  return <StatusBadge tone={tone}>{label}</StatusBadge>;
}

function WatchCard({ title, icon, badge, children, checkedAt, href }: {
  title: string;
  icon: "chart-line" | "upload" | "stack";
  badge: ReactNode;
  children: ReactNode;
  checkedAt?: string;
  href: string;
}) {
  return (
    <article className="workspace-watch-card">
      <header className="workspace-watch-card-heading">
        <Icon name={icon} size="sm" aria-hidden="true" />
        <h3>{title}</h3>
        {badge}
      </header>
      <div className="workspace-watch-body">{children}</div>
      <CollectionCardFooter title={title} timestampLabel="核验" timestamp={checkedAt}
        action={{ href, label: "详情", ariaLabel: `查看${title}详情` }} />
    </article>
  );
}

export function WorkspaceWatch({ pendingWork, sampleSnapshot }: {
  pendingWork: readonly { id: string; title: string; detail: string }[] | undefined;
  sampleSnapshot?: HomeMonitoring;
}) {
  const [snapshot, setSnapshot] = useState<HomeMonitoring | undefined>(sampleSnapshot);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function refresh() {
    if (sampleSnapshot) {
      setSnapshot({ ...sampleSnapshot, checkedAt: new Date().toISOString() });
      setNotice("\u5c55\u793a\u6837\u672c\u5df2\u5237\u65b0\uff0c\u672a\u53d1\u8d77\u771f\u5b9e\u670d\u52a1\u6838\u9a8c");
      return;
    }
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setNotice("");
    try {
      const response = await fetch("/api/platform-check?view=home", {
        cache: "no-store",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]),
      });
      if (controller.signal.aborted) return;
      if (!response.ok) {
        setSnapshot(undefined);
        setNotice(response.status === 401 || response.status === 403 ? "\u5f53\u524d\u8d26\u53f7\u6216\u5de5\u4f5c\u7a7a\u95f4\u65e0\u6cd5\u67e5\u770b\u76d1\u6d4b" : "\u6682\u65f6\u65e0\u6cd5\u8bfb\u53d6\u76d1\u6d4b\uff0c\u53ef\u91cd\u65b0\u5c1d\u8bd5");
        return;
      }
      const data: HomeMonitoring = await response.json();
      if (controller.signal.aborted) return;
      setSnapshot(data);
      setNotice("\u76d1\u6d4b\u5df2\u66f4\u65b0");
    } catch {
      if (controller.signal.aborted) return;
      setSnapshot(undefined);
      setNotice("\u6682\u65f6\u65e0\u6cd5\u8bfb\u53d6\u76d1\u6d4b\uff0c\u53ef\u91cd\u65b0\u5c1d\u8bd5");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  const checks = snapshot?.checks;
  const service = checks ? monitoringStatus([checks.atlas, checks.runos]) : "waiting";
  const details = productRoutes.platformCheck + "#platform-checks";
  return (
    <section className="workspace-watch-section" aria-labelledby="workspace-watch-title" aria-busy={loading}>
      <SectionHeader level={2} className="workspace-section-title" divider={false}
        title={<span id="workspace-watch-title">{"\u9700\u8981\u5173\u6ce8"}</span>}
        action={<Button type="button" variant="outline" size="default" disabled={loading} onClick={refresh}>
          <Icon name="refresh" size="sm" aria-hidden="true" />{loading ? "\u6b63\u5728\u5237\u65b0" : "\u5237\u65b0\u76d1\u6d4b"}
        </Button>}
      />
      <p className={snapshot ? "sr-only" : "workspace-watch-notice"} role="status">{notice}</p>
      <div className="workspace-watch-grid">
        <WatchCard title={"\u670d\u52a1\u8fd0\u884c"} icon="chart-line" badge={<WatchStatus state={service} />} checkedAt={snapshot?.checkedAt} href={details}>
          <dl><div><dt>Atlas</dt><dd>{checks?.atlas.detail ?? "\u7b49\u5f85\u5237\u65b0\u6838\u9a8c"}</dd></div>
            <div><dt>Runos</dt><dd>{checks?.runos.detail ?? "\u7b49\u5f85\u5237\u65b0\u6838\u9a8c"}</dd></div></dl>
        </WatchCard>
        <WatchCard title={"\u5f00\u901a\u4e0e\u6570\u636e\u63a5\u5165"} icon="upload" badge={<WatchStatus state={checks?.provisioning.state ?? "waiting"} />} checkedAt={snapshot?.checkedAt} href={details}>
          <p>{checks?.provisioning.detail ?? "\u5237\u65b0\u540e\u8bfb\u53d6\u5f53\u524d\u5de5\u4f5c\u7a7a\u95f4\u7684\u5f00\u901a\u6838\u9a8c\u72b6\u6001\u3002"}</p>
        </WatchCard>
        <WatchCard title={"\u5185\u5bb9\u5f85\u66f4\u65b0"} icon="stack" href={productRoutes.work}
          badge={<StatusBadge tone="neutral">{pendingWork ? (pendingWork.length ? "\u5f85\u5904\u7406" : "\u672c\u9875\u6682\u65e0") : "\u5f85\u8bfb\u53d6"}</StatusBadge>}>
          {pendingWork?.length ? <ul>{pendingWork.map(({ id, detail, title }) => (
            <li key={id}><a href={productRoutes.work + "/" + encodeURIComponent(id)}>{title}</a><p>{detail}</p></li>
          ))}</ul> : <p>{pendingWork ? "\u672c\u9875\u5de5\u4f5c\u8bb0\u5f55\u6ca1\u6709\u672a\u5b8c\u6210\u7684\u66f4\u65b0\u3002" : "\u5f53\u524d\u5de5\u4f5c\u8bb0\u5f55\u4e0d\u53ef\u7528\u3002"}</p>}
        </WatchCard>
      </div>
    </section>
  );
}
