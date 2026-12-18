"use client";

import * as React from "react";
import { Button, Card, CardContent, Stack, Textarea } from "../ds";
import { handleChatComposerKey } from "../chat/chat-keyboard";
import { agentDraftKey, type AgentComposerState, type AgentScope } from "./agent-interaction-model";

export interface AgentComposerRequest {
  readonly scope: AgentScope;
  readonly conversationId: string;
  readonly draft: string;
}

export interface AgentComposerProps {
  readonly scope: AgentScope;
  readonly conversationId: string;
  readonly value: string;
  readonly state: AgentComposerState;
  readonly labels: {
    readonly input: string;
    readonly placeholder: string;
    readonly send: string;
    readonly retry: string;
    readonly stop: string;
    readonly sending: string;
    readonly blocked: string;
    readonly failed: string;
    readonly dispatchFailed: string;
    readonly keyboardHint: string;
  };
  readonly context: React.ReactNode;
  readonly scopeHint: string;
  readonly onValueChange: (value: string) => void;
  /** Promise covers dispatch only; resolution does not imply task success. */
  readonly onSend: (request: AgentComposerRequest) => void | Promise<void>;
  readonly onStop?: () => void | Promise<void>;
}

/** Scope-keyed local dispatch state; draft persistence belongs to the adapter. */
export function AgentComposer(props: AgentComposerProps) {
  return <ScopedComposer key={agentDraftKey(props.scope, props.conversationId)} {...props} />;
}

function ScopedComposer({
  scope, conversationId, value, state, labels, context, scopeHint, onValueChange, onSend, onStop,
}: AgentComposerProps) {
  const id = React.useId();
  const [dispatching, setDispatching] = React.useState(false);
  const [dispatchFailed, setDispatchFailed] = React.useState(false);
  const inFlight = React.useRef(false);
  const mounted = React.useRef(false);
  React.useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const sending = state === "sending";
  const blocked = state === "blocked";
  const canSend = !sending && !blocked && !dispatching && value.trim().length > 0;

  async function dispatch(action: () => void | Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setDispatching(true);
    setDispatchFailed(false);
    try { await action(); }
    catch { if (mounted.current) setDispatchFailed(true); }
    finally {
      inFlight.current = false;
      if (mounted.current) setDispatching(false);
    }
  }

  return (
    <Card data-composer-state={state}>
      <CardContent>
        <form aria-label={labels.input} onSubmit={event => {
          event.preventDefault();
          if (canSend && !inFlight.current) {
            void dispatch(() => onSend({ scope, conversationId, draft: value }));
          }
        }}>
          <Stack gap="md">
            <label className="sr-only" htmlFor={id}>{labels.input}</label>
            <Textarea id={id} value={value} placeholder={labels.placeholder} rows={4}
              aria-describedby={`${id}-hint ${id}-status`}
              onChange={event => onValueChange(event.currentTarget.value)}
              onKeyDown={event => handleChatComposerKey(event, canSend)} />
            <div className="flex flex-wrap items-center justify-between gap-md">
              <div className="min-w-0 text-body-small text-muted-foreground break-words">{context}</div>
              {sending ? (
                <Button type="button" size="default" variant="outline" disabled={dispatching || !onStop}
                  onClick={() => { if (onStop) void dispatch(onStop); }}>{labels.stop}</Button>
              ) : (
                <Button type="submit" size="default" disabled={!canSend}>
                  {state === "failed" ? labels.retry : labels.send}
                </Button>
              )}
            </div>
            <p id={`${id}-hint`} className="text-body-small text-muted-foreground break-words">
              {scopeHint}{" "}{labels.keyboardHint}
            </p>
            <p id={`${id}-status`} role="status" aria-live="polite" aria-atomic="true" className="text-body-small break-words">
              {dispatchFailed ? labels.dispatchFailed : blocked ? labels.blocked : sending ? labels.sending : state === "failed" ? labels.failed : ""}
            </p>
          </Stack>
        </form>
      </CardContent>
    </Card>
  );
}
