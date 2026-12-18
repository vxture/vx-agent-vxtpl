/**
 * Recent-work cards with status, records and accessible segmented progress.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Component
 * @author AI-Generated
 * @date 2026-11-25
 */

import { Icon, StatusBadge } from "../ds";
import { InlinePerson } from "./inline-person";
import { productRoutes } from "./product-experience";
import type { RecentWorkItem } from "./recent-work";
import { CollectionCardFooter } from "./collection-card-footer";
import "./workspace-home.css";

export function RecentWorkCard({ item, showLink = true }: { item: RecentWorkItem; showLink?: boolean }) {
  const { progress, status } = item;
  return (
    <article className="workspace-work-card" data-tone={status.tone} lang="zh-CN">
      <div className="workspace-work-card-top">
        <span><Icon name="timer" size="sm" aria-hidden="true" /> {item.kind}</span>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </div>
      <div className="workspace-work-card-copy">
        <h3>{item.title}</h3>
        {item.description && <p>{item.description}</p>}
      </div>
      <div className="workspace-work-owner" role="group" aria-label="协作成员">
        <span data-work-actor="owner">
          {item.owner ? <InlinePerson name={item.owner.name} picture={item.owner.picture} /> : <span className="text-muted-foreground">待同步</span>}
        </span>
        <span data-work-actor="agent">
          {item.agent ? <InlinePerson name={item.agent.name} picture={item.agent.picture || "/ai-agent-32.png"} /> : <span className="text-muted-foreground">未分配</span>}
        </span>
      </div>
      {progress && (
        <div className="workspace-work-progress">
          <div className="workspace-work-progress-label">
            <span><Icon name="target" size="sm" aria-hidden="true" /> {progress.label}</span>
            <span className="workspace-work-progress-percent">{progress.percent}%</span>
          </div>
          <ol aria-label={"\u5de5\u4f5c\u8fdb\u5ea6"}>
            {progress.stages.map(({ label, state }) => (
              <li key={label} data-progress={state}>
                <span className="sr-only">{label} {state === "complete" ? "\u5df2\u5b8c\u6210" : state === "current" ? "\u5230\u8fbe\u9636\u6bb5" : "\u672a\u5f00\u59cb"}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      <CollectionCardFooter title={item.title} timestampLabel="更新" timestamp={item.updatedAt}
        action={showLink ? { href: `${productRoutes.work}/${encodeURIComponent(item.id)}`, label: "进入", ariaLabel: `进入 ${item.title}` } : undefined} />
    </article>
  );
}
