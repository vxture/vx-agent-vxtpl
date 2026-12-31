import assert from "node:assert/strict";
import { test } from "node:test";
import { watchAssistantProgress } from "./assistant-progress";

class Page extends EventTarget {
  hidden = false;

  setHidden(hidden: boolean) {
    this.hidden = hidden;
    this.dispatchEvent(new Event("visibilitychange"));
  }
}

test("progress polling pauses while hidden and refreshes once when visible again", t => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const page = new Page();
  let requests = 0;
  const stop = watchAssistantProgress(page, () => { requests++; });
  t.mock.timers.tick(2999);
  assert.equal(requests, 0);
  t.mock.timers.tick(1);
  assert.equal(requests, 1);

  page.setHidden(true);
  t.mock.timers.tick(12_000);
  assert.equal(requests, 1);
  page.setHidden(false);
  page.setHidden(false);
  assert.equal(requests, 2);
  t.mock.timers.tick(3000);
  assert.equal(requests, 3);

  stop();
  page.setHidden(true);
  page.setHidden(false);
  t.mock.timers.tick(9000);
  assert.equal(requests, 3);
});

test("an initially hidden tab waits for visibility before starting its progress read", t => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const page = new Page();
  page.hidden = true;
  let requests = 0;
  const stop = watchAssistantProgress(page, () => { requests++; });
  t.mock.timers.tick(9000);
  assert.equal(requests, 0);
  page.setHidden(false);
  assert.equal(requests, 1);
  stop();
});
