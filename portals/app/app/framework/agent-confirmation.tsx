"use client";
import * as React from "react";
import { Button, Card, CardContent, CardHeader, CardTitle, Stack, StatusBadge } from "../ds";
import { isAgentConfirmationCurrent, sameAgentScope, type AgentConfirmationBinding, type AgentDecisionState } from "./agent-interaction-model";

export interface AgentConfirmationProps {
  readonly binding: AgentConfirmationBinding;
  readonly current: Pick<AgentConfirmationBinding, "scope" | "operationId" | "operationVersion">;
  readonly state: AgentDecisionState;
  readonly now: number;
  readonly title: string;
  readonly impact: string;
  readonly notice: string;
  readonly labels: Readonly<Record<AgentDecisionState, string>> & { readonly approve: string; readonly reject: string; readonly failed: string };
  readonly onDecision: (decision: "approve" | "reject", binding: AgentConfirmationBinding) => void | Promise<void>;
}

export function AgentActionConfirmation(props: AgentConfirmationProps) {
  if (!sameAgentScope(props.binding.scope, props.current.scope)) return <p role="status">{props.labels.expired}</p>;
  const key = JSON.stringify([props.binding, props.current]);
  return <Confirmation key={key} {...props} />;
}
function Confirmation({ binding, current, state, now, title, impact, notice, labels, onDecision }: AgentConfirmationProps) {
  const id = React.useId();
  const lock = React.useRef(false);
  const [pending, setPending] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [clock, setClock] = React.useState(() => Math.max(now, Date.now()));
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  React.useEffect(() => {
    const remaining = binding.expiresAt - Math.max(now, Date.now());
    if (!Number.isFinite(remaining) || remaining <= 0) return;
    const timer = setTimeout(() => setClock(Math.max(now, Date.now())), Math.max(0, Math.min(remaining + 1, 2147483647)));
    return () => clearTimeout(timer);
  }, [binding.expiresAt, now, clock]);
  const valid = isAgentConfirmationCurrent(binding, current, Math.max(now, clock));
  const display = state !== "pending" ? state : pending ? "submitting" : !valid ? "expired" : "pending";
  async function decide(decision: "approve" | "reject") {
    // Recheck wall time on activation, including a click queued after expiry.
    if (lock.current || state !== "pending" || !isAgentConfirmationCurrent(binding, current, Math.max(now, Date.now()))) return;
    lock.current = true; setPending(true); setFailed(false);
    try { await onDecision(decision, binding); }
    catch { lock.current = false; if (mounted.current) { setFailed(true); setPending(false); } }
    // Accepted dispatch stays locked until the host supplies a decision receipt.
    // A transport resolution is not approval and must not enable duplicate decisions.
  }
  return (
    <Card role="group" aria-labelledby={id} data-decision-state={display}>
      <CardHeader><div className="flex flex-wrap items-start justify-between gap-md">
        <CardTitle id={id}>{title}</CardTitle>
        <StatusBadge tone={display === "approved" ? "success" : display === "expired" ? "neutral" : "warning"}>{labels[display]}</StatusBadge>
      </div></CardHeader>
      <CardContent><Stack gap="md">
        <p className="text-body whitespace-pre-wrap break-words">{impact}</p>
        <p className="text-body-small text-muted-foreground break-words">{notice}</p>
        {display === "pending" && <div className="flex flex-wrap gap-md">
          <Button type="button" size="default" variant="secondary" onClick={() => void decide("reject")}>{labels.reject}</Button>
          <Button type="button" size="default" onClick={() => void decide("approve")}>{labels.approve}</Button>
        </div>}
        <p role="status" aria-live="polite" className="text-body-small">{failed ? labels.failed : labels[display]}</p>
      </Stack></CardContent>
    </Card>
  );
}
