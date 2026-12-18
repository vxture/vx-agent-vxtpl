import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AgentRunReceipt, type AgentRunReceiptProps } from "./agent-run-receipt";

const props: AgentRunReceiptProps = {
  receipt: {
    scope: { actorId: "a", workspaceId: "w", contextVersion: "1" },
    runId: "run-a", revision: 1, state: "running", title: "Review resources",
    detail: "Checking selected files",
  },
  connection: "connected",
  labels: {
    queued: "Queued", running: "Running", "awaiting-confirmation": "Awaiting confirmation",
    cancelling: "Cancelling", succeeded: "Succeeded", partial: "Partial", failed: "Failed",
    cancelled: "Cancelled", "outcome-unknown": "Outcome unknown",
  },
  actionLabels: {
    "request-cancel": "Request cancellation", "review-confirmation": "Review action",
    "view-result": "View result", "view-details": "View details", "query-status": "Check status",
  },
  unknownOutcomeDetail: "Check the original operation before continuing",
  onAction: () => assert.fail("Rendering must not execute an action"),
};

test("disconnected active run shows uncertainty and query action, not stale progress", () => {
  const html = renderToStaticMarkup(createElement(AgentRunReceipt, { ...props, connection: "unavailable" }));
  assert.match(html, /Outcome unknown/);
  assert.match(html, /Check status/);
  assert.match(html, /Check the original operation/);
  assert.doesNotMatch(html, /Checking selected files|Request cancellation/);
});

test("cancellation pending is distinct from cancelled and never provides replay", () => {
  const html = renderToStaticMarkup(createElement(AgentRunReceipt, {
    ...props, receipt: { ...props.receipt, state: "cancelling" },
  }));
  assert.match(html, /data-run-state="cancelling"/);
  assert.match(html, /Cancelling/);
  assert.match(html, /Check status/);
  assert.doesNotMatch(html, /Cancelled|Retry|Request cancellation/);
});

test("server-confirmed result remains visible during reconnection", () => {
  const html = renderToStaticMarkup(createElement(AgentRunReceipt, {
    ...props, connection: "reconnecting",
    receipt: { ...props.receipt, state: "succeeded", evidenceId: "r-1", detail: "Verified result" },
  }));
  assert.match(html, /Succeeded/);
  assert.match(html, /Verified result/);
  assert.match(html, /View result/);
  assert.doesNotMatch(html, /Outcome unknown/);
});

test("pending action is disabled and informational instances have no action control", () => {
  const pending = renderToStaticMarkup(createElement(AgentRunReceipt, { ...props, actionPending: true }));
  assert.match(pending, /<button[^>]*disabled=""/);
  const readOnly = renderToStaticMarkup(createElement(AgentRunReceipt, { ...props, onAction: undefined }));
  assert.doesNotMatch(readOnly, /<button/);
  assert.match(readOnly, /role="status"/);
  assert.match(readOnly, /aria-labelledby=/);
});
