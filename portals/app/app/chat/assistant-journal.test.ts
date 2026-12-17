import assert from "node:assert/strict";
import { test } from "node:test";
import { assistantHistory, restoreJournal, type AssistantTurn } from "./assistant-journal";
import { MAX_HISTORY_MESSAGES, MAX_MESSAGE_LENGTH, type ChatReply } from "./types";

test("assistant reload retains drafts and never treats an interrupted request as ready to send", () => {
  const journal = restoreJournal(null);
  const conversation = journal.conversations[0];
  conversation.draft = "Continue drafting";
  conversation.turns = [{ id: "request", prompt: "Continue drafting", state: "pending" }];
  const recovered = restoreJournal(JSON.stringify(journal));
  assert.equal(recovered.activeId, conversation.id);
  assert.equal(recovered.conversations[0].draft, conversation.draft);
  assert.equal(recovered.conversations[0].turns[0].state, "unknown");
});

test("model history includes only completed pairs and fits the chat route limits", () => {
  const reply: ChatReply = {
    message: { role: "assistant", content: "a".repeat(MAX_MESSAGE_LENGTH + 1) },
    mode: "mock", modelCode: "sample", skillCode: null,
  };
  const turns: AssistantTurn[] = Array.from({ length: 16 },
    (_, index) => ({ id: String(index), prompt: `prompt ${index}`, state: "received", reply }));
  turns.push({ id: "unknown", prompt: "uncertain", state: "unknown" });
  const request = assistantHistory(turns, "New prompt");
  assert.equal(request.length, MAX_HISTORY_MESSAGES - 1);
  assert.equal(request[0].content, "prompt 7");
  assert.equal(request[1].content.length, MAX_MESSAGE_LENGTH);
  assert.deepEqual(request.at(-1), { role: "user", content: "New prompt" });
});
