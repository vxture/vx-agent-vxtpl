"use client";
import * as React from "react";
import { Banner, Button, Card, CardContent, CardHeader, CardTitle, Stack, StatusBadge } from "../ds";
import { sameAgentScope, type AgentArtifact, type AgentArtifactState, type AgentContextState, type AgentScope } from "./agent-interaction-model";
import { permittedAgentHref, type AgentEvidence } from "./agent-content-model";

export interface AgentContextSummaryProps {
  readonly scope: AgentScope;
  readonly activeScope: AgentScope;
  readonly state: AgentContextState;
  readonly title: string;
  readonly scopeLabel: string;
  readonly resources: readonly AgentEvidence[];
  readonly labels: Readonly<Record<AgentContextState, string>> & { readonly unavailable: string };
  readonly notice: string;
}
export function AgentContextSummary({ scope, activeScope, state, title, scopeLabel, resources, labels, notice }: AgentContextSummaryProps) {
  if (!sameAgentScope(scope, activeScope)) return <p role="status">{labels.changed}</p>;
  const display = sameAgentScope(scope, activeScope) ? state : "changed";
  return <Card><CardHeader><CardTitle>{title}</CardTitle><StatusBadge tone={display === "current" ? "neutral" : "warning"}>{labels[display]}</StatusBadge></CardHeader>
    <CardContent><Stack gap="md">
      <p className="text-body break-words">{scopeLabel}</p>
      {display === "current" && <ul className="text-body-small break-words">{resources.map(item => {
        const href = item.unavailable ? undefined : permittedAgentHref(item.href);
        return <li key={item.id}>{href ? <a href={href} className="title-link">{item.title}</a> : <span>{item.title} ({labels.unavailable})</span>} / {item.version}</li>;
      })}</ul>}
      <p className="text-body-small text-muted-foreground">{notice}</p>
    </Stack></CardContent></Card>;
}

export interface AgentArtifactReferenceProps {
  readonly artifact: AgentArtifact;
  readonly activeScope: AgentScope;
  readonly description: string;
  readonly labels: Readonly<Record<AgentArtifactState, string>> & { readonly open: string; readonly preview: string };
}
export function AgentArtifactReference({ artifact, activeScope, description, labels }: AgentArtifactReferenceProps) {
  if (!sameAgentScope(artifact.scope, activeScope)) return <p role="status" data-artifact-state="unavailable">{labels.unavailable}</p>;
  const state = sameAgentScope(artifact.scope, activeScope) ? artifact.state : "unavailable";
  const href = state === "ready" || state === "partial" ? permittedAgentHref('href' in artifact ? artifact.href : undefined)
    : state === "draft" ? permittedAgentHref('previewHref' in artifact ? artifact.previewHref : undefined) : undefined;
  const display = (state === "ready" || state === "partial") && !href ? "unavailable" : state;
  return <Card data-artifact-state={display}><CardHeader><CardTitle>{artifact.title}</CardTitle>
    <StatusBadge tone={display === "ready" ? "success" : display === "partial" || display === "unavailable" ? "warning" : "neutral"}>{labels[display]}</StatusBadge></CardHeader>
    <CardContent><Stack gap="md"><p className="text-body break-words">{description}</p>
      <p className="text-body-small text-muted-foreground break-words">{artifact.version} / {artifact.sourceId}</p>
      {href && <div><Button asChild size="default" variant="outline"><a href={href}>{state === "draft" ? labels.preview : labels.open}</a></Button></div>}
    </Stack></CardContent></Card>;
}

export type AgentRecoveryReason = "connection" | "session" | "permission" | "service" | "scope";
export function AgentRecovery({ reason, title, description, actionLabel, failureLabel, onRecover, pending = false }: {
  readonly reason: AgentRecoveryReason;
  readonly title: string;
  readonly description: string;
  readonly actionLabel: string;
  readonly failureLabel: string;
  readonly onRecover: () => void | Promise<void>;
  readonly pending?: boolean;
}) {
  const [busy, setBusy] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const lock = React.useRef(false);
  const mounted = React.useRef(true);
  React.useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  return <div data-recovery-reason={reason}><Banner tone="warning" title={title} description={description} />
    <Button type="button" size="default" variant="outline" disabled={pending || busy} onClick={async () => {
      if (lock.current || pending) return; lock.current = true; setBusy(true); setFailed(false);
      try { await onRecover(); } catch { if (mounted.current) setFailed(true); }
      finally { lock.current = false; if (mounted.current) setBusy(false); }
    }}>{actionLabel}</Button><p role="status" aria-live="polite">{failed ? failureLabel : ""}</p></div>;
}
