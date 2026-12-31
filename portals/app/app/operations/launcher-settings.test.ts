import assert from "node:assert/strict";
import { test } from "node:test";
import { effectiveConfiguration } from "@vxturestudio/app-framework/contracts";
import { applyLauncherRecommendations, launcherRecommendations, launcherRegistry, launcherTarget } from "./launcher-settings";

const emberstorm = "launcher.emberstorm.recommendation";
const consultation = "launcher.consultation.recommendation";

function storedRecommendations(values: Record<string, string>) {
  return launcherRecommendations(effectiveConfiguration(launcherRegistry, [{
    ...launcherTarget, revision: 1, values,
  }]).values);
}

test("existing Emberstorm profiles retain their level and disable consultation by default", () => {
  assert.deepEqual(launcherRecommendations(), { play: 2, consultation: 0 });
  assert.deepEqual(storedRecommendations({ [emberstorm]: "3" }), { play: 3, consultation: 0 });
});

test("customer launcher applies the published flame count to each configured section", () => {
  for (const count of [0, 1, 2, 3]) {
    const levels = storedRecommendations({ [emberstorm]: String(count), [consultation]: "3" });
    const [group] = applyLauncherRecommendations([{
      key: "workspace", label: "Workspace",
      items: [{ key: "play", icon: "play" }, { key: "consultation", icon: "chat-circle" }, { key: "work", icon: "workspace" }],
    }], levels);
    const entries = group!.items;
    for (const [key, expected] of [["play", count], ["consultation", 3]] as const) {
      const item = entries.find(entry => entry.key === key);
      assert.ok(item);
      assert.equal(item.tags?.length ?? 0, expected);
      assert.ok(item.tags?.every(tag => tag.hot) ?? true);
    }
    assert.ok(entries.filter(item => item.key !== "play" && item.key !== "consultation").every(item => !item.tags));
  }
  assert.throws(() => storedRecommendations({ [consultation]: "4" }));
});
