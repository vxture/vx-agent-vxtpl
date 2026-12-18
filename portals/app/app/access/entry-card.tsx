/**
 * Entry card rendered in a page, landing panel or recovery dialog.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Component
 * @author AI-Generated
 * @date 2026-11-25
 */

import type { DisplayIdentity } from "../auth/lib/display";
import { displayNameFor, workspaceLabelFor } from "../auth/lib/display";
import { InlinePerson } from "../framework/inline-person";
import { entryText, type EntryLocale, type EntryStatus } from "./entry-copy";
import "./gate.css";

export type EntryAction = {
  labels: readonly [string, string];
  disabled?: boolean;
} & ({ href: string; newTab?: boolean } | { onClick: () => void });

export function EntryCard({
  productName,
  status,
  locale,
  actions = [],
  overlay = false,
  titleId,
  copy: suppliedCopy,
  identity,
}: {
  productName: string;
  status: EntryStatus;
  locale: EntryLocale;
  actions?: ReadonlyArray<EntryAction>;
  overlay?: boolean;
  titleId?: string;
  copy?: readonly [string, string, string, string];
  identity?: DisplayIdentity;
}) {
  const zh = locale === "zh-CN";
  const copy = suppliedCopy ?? entryText[status];
  const Title = overlay ? "h2" : "h1";
  return (
    <section className="vx-entry-card" data-entry-state={status} lang={locale} aria-busy={status === "checking"}>
      <div className="vx-entry-content">
      <div className="vx-entry-card-heading" role={status === "checking" ? "status" : undefined}>
        <p className="vx-entry-welcome">WELCOME TO {productName}</p>
        <Title id={titleId}>{copy[zh ? 0 : 2]}</Title>
      </div>
      <div className="vx-entry-motif" aria-hidden="true" />
      <div className="vx-entry-core">
      {identity && <div className="vx-entry-identity"><InlinePerson name={displayNameFor(identity)} picture={identity.picture} /><p>{workspaceLabelFor(identity)}</p></div>}
      <div className="vx-entry-card-actions">
        {actions.map((action, index) => {
          const label = action.labels[zh ? 0 : 1];
          const className = index === 0 ? "vx-entry-action vx-entry-action-primary" : "vx-entry-action";
          return "href" in action
            ? <a className={className} key={label} href={action.href} target={action.newTab ? "_blank" : undefined} rel={action.newTab ? "noopener" : undefined}>{label}</a>
            : <button className={className} key={label} type="button" onClick={action.onClick} disabled={action.disabled}>{label}</button>;
        })}
      </div>
      </div>
      <p className="vx-entry-card-footnote">{copy[zh ? 1 : 3]}</p>
      </div>
    </section>
  );
}
