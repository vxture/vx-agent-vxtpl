import assert from "node:assert/strict";
import { test } from "node:test";
import { citationLink, groundedParagraphs, knowledgeSources } from "./evidence";

test("reviewed KARDA excerpts retain only disclosed provenance and usable links", () => {
  const valid = { releaseId: "release-1", title: "Review notes", body: "Supporting passage", verificationState: "reviewed_release",
    locator: { start: 3, end: 21 }, uri: "https://example.org/source", privateMetadata: "omit" };
  assert.deepEqual(knowledgeSources({ format: "karda-knowledge-supply/v1", items: [valid,
    { ...valid, body: "" }, { ...valid, verificationState: "draft" }] }), [{
    id: "K1", title: "Review notes", kind: "knowledge", excerpt: "Supporting passage", location: "release-1 · 3–21", links: ["https://example.org/source"],
  }]);
  assert.equal(citationLink("javascript:alert(1)"), undefined);
  assert.equal(citationLink("https://user:secret@example.org"), undefined);
});

test("answers reject missing or fabricated citation IDs", () => {
  const sources = [{ id: "K1", kind: "knowledge" as const, title: "Notes", excerpt: "Evidence", links: [] }];
  const answer = (citations: string[]) => JSON.stringify({ paragraphs: [{ text: "Answer", citations }], gaps: [] });
  assert.throws(() => groundedParagraphs(answer(["W7"]), sources));
  assert.throws(() => groundedParagraphs(answer([]), sources));
  assert.deepEqual(groundedParagraphs(answer(["K1", "K1"]), sources).paragraphs, [{ text: "Answer", citations: ["K1"] }]);
});
