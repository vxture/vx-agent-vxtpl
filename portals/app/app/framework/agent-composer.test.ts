import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AgentComposer, type AgentComposerProps } from "./agent-composer";

const props: AgentComposerProps = {
  scope: { actorId: "actor", workspaceId: "space", contextVersion: "1" },
  conversationId: "conversation", value: "Keep my draft", state: "draft", context: "Selected resources",
  scopeHint: "Current workspace", onValueChange: () => assert.fail("Render cannot change draft"),
  onSend: () => assert.fail("Render cannot send"),
  labels: { input: "Message", placeholder: "Write a message", send: "Send", retry: "Send again",
    stop: "Stop generation", sending: "Generating", blocked: "Sign in to continue",
    failed: "Draft kept", dispatchFailed: "Dispatch failed; draft kept", keyboardHint: "Shift+Enter inserts a line" },
};
const render = (change: Partial<AgentComposerProps>) => renderToStaticMarkup(createElement(AgentComposer, { ...props, ...change }));

test("empty or whitespace input cannot submit", () => {
  for (const value of ["", " \n "]) assert.match(render({ value }), /<button[^>]*type="submit"[^>]*disabled=""/);
});
test("blocked state preserves an editable draft and disables submission", () => {
  const html = render({ state: "blocked" });
  assert.match(html, /Keep my draft<\/textarea>/);
  assert.match(html, /Sign in to continue/);
  assert.match(html, /<button[^>]*type="submit"[^>]*disabled=""/);
  assert.doesNotMatch(html, /<textarea[^>]*\s(?:disabled|readonly)(?:=|\s|>)/);
});
test("sending shows stop generation and never renders a submit control", () => {
  const html = render({ state: "sending", onStop: () => {} });
  assert.match(html, /Stop generation/);
  assert.match(html, /Generating/);
  assert.doesNotMatch(html, /type="submit"/);
});
test("failed input needs explicit resend and remains labelled with context and hint", () => {
  const html = render({ state: "failed" });
  assert.match(html, /Send again/);
  assert.match(html, /Draft kept/);
  assert.match(html, /Keep my draft<\/textarea>/);
  assert.match(html, /aria-describedby=/);
  assert.match(html, /role="status"/);
  assert.match(html, /Selected resources/);
});
