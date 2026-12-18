"use client";
import * as React from "react";
import { Button, Stack } from "../ds";
import type { AgentMessageRole } from "./agent-interaction-model";
import { permittedAgentHref, type AgentEvidence } from "./agent-content-model";

export interface AgentMessageProps {
  readonly role: AgentMessageRole;
  readonly speaker: string;
  readonly body: string;
  readonly state?: "complete" | "streaming" | "interrupted";
  readonly stateLabel?: string;
  readonly evidence?: readonly AgentEvidence[];
  readonly unavailableLabel: string;
  readonly copyLabel?: string;
  readonly copyFailedLabel?: string;
  readonly onCopy?: (body: string) => void | Promise<void>;
}

/** Plain text by default; no raw HTML, implicit tool success or hidden reasoning. */
export function AgentMessage({ role, speaker, body, state = "complete", stateLabel, evidence = [],
  unavailableLabel, copyLabel, copyFailedLabel, onCopy }: AgentMessageProps) {
  const heading = React.useId();
  const [copyFailed, setCopyFailed] = React.useState(false);
  return (
    <article aria-labelledby={heading} data-message-role={role} data-message-state={state}
      className={role === "user" ? "rounded-md bg-secondary p-md" : "p-md"}>
      <Stack gap="md">
        <p id={heading} className="text-label">{speaker}</p>
        <p className="text-body whitespace-pre-wrap break-words" aria-busy={state === "streaming"}>{body}</p>
        {stateLabel && <p role="status" className="text-body-small text-muted-foreground">{stateLabel}</p>}
        {evidence.length > 0 && <ul className="text-body-small break-words">{evidence.map(item => {
          const href = item.unavailable ? undefined : permittedAgentHref(item.href);
          return <li key={item.id}>{href ? <a href={href} className="title-link">{item.title}</a> : <span>{item.title} ({unavailableLabel})</span>}{item.version && ` / ${item.version}`}</li>;
        })}</ul>}
        {onCopy && copyLabel && <div><Button type="button" size="sm" variant="ghost" onClick={async () => {
          setCopyFailed(false); try { await onCopy(body); } catch { setCopyFailed(true); }
        }}>{copyLabel}</Button></div>}
        {copyFailed && <p role="status">{copyFailedLabel}</p>}
      </Stack>
    </article>
  );
}
