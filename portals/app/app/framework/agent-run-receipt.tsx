"use client";

import * as React from "react";
import { Button, Card, CardContent, CardHeader, CardTitle, Stack, StatusBadge } from "../ds";
import {
  getAgentRunDisplayState, type AgentRunReceipt as RunReceipt,
  type AgentRunState, type AgentScope,
} from "./agent-interaction-model";

export type AgentRunAction = "request-cancel" | "review-confirmation" | "view-result" | "view-details" | "query-status";

const PRESENTATION = {
  queued: { tone: "neutral", action: "request-cancel" },
  running: { tone: "info", action: "request-cancel" },
  "awaiting-confirmation": { tone: "warning", action: "review-confirmation" },
  cancelling: { tone: "neutral", action: "query-status" },
  succeeded: { tone: "success", action: "view-result" },
  partial: { tone: "warning", action: "view-result" },
  failed: { tone: "danger", action: "view-details" },
  cancelled: { tone: "neutral", action: "view-details" },
  "outcome-unknown": { tone: "warning", action: "query-status" },
} as const satisfies Record<AgentRunState, { tone: string; action: AgentRunAction }>;

export interface AgentRunActionEvent {
  readonly action: AgentRunAction;
  readonly scope: AgentScope;
  readonly runId: string;
  readonly revision: number;
}

export interface AgentRunReceiptProps {
  /** Adapter-verified receipt, reconciled by acceptAgentRunReceipt. */
  readonly receipt: RunReceipt;
  readonly connection: Parameters<typeof getAgentRunDisplayState>[1];
  readonly labels: Readonly<Record<AgentRunState, string>>;
  readonly actionLabels: Readonly<Record<AgentRunAction, string>>;
  /** Required because a last-known detail can be misleading while disconnected. */
  readonly unknownOutcomeDetail: string;
  readonly metadata?: React.ReactNode;
  readonly actionPending?: boolean;
  readonly onAction?: (event: AgentRunActionEvent) => void;
}

/** Controlled template composition. No router, service client, retry or persistence. */
export function AgentRunReceipt({
  receipt, connection, labels, actionLabels, unknownOutcomeDetail,
  metadata, actionPending = false, onAction,
}: AgentRunReceiptProps) {
  const titleId = React.useId();
  const state = getAgentRunDisplayState(receipt, connection);
  const { tone, action } = PRESENTATION[state];
  return (
    <Card role="group" aria-labelledby={titleId} data-run-state={state}>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-md">
          <CardTitle id={titleId} className="min-w-0 break-words">{receipt.title}</CardTitle>
          <span role="status" aria-live="polite" aria-atomic="true">
            <StatusBadge tone={tone}>{labels[state]}</StatusBadge>
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap="md">
          <p className="text-body whitespace-pre-wrap break-words">
            {state === "outcome-unknown" ? unknownOutcomeDetail : receipt.detail}
          </p>
          {metadata && <div className="text-body-small text-muted-foreground break-words">{metadata}</div>}
          {onAction && (
            <div className="flex flex-wrap gap-md">
              <Button type="button" size="default" variant="secondary" disabled={actionPending}
                onClick={() => onAction({ action, scope: receipt.scope, runId: receipt.runId, revision: receipt.revision })}>
                {actionLabels[action]}
              </Button>
            </div>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
