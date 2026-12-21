import assert from "node:assert/strict";
import { test } from "node:test";
import { restoreJournal } from "./assistant-journal";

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
