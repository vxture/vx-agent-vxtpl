import assert from "node:assert/strict";
import { test } from "node:test";
import { effectiveConfiguration } from "@vxturestudio/app-framework/contracts";
import { launcherRegistry, launcherTarget, recommendationKey, recommendationLevel, recommendationTags } from "./launcher-settings";

test("the published recommendation controls the launcher flame count", () => {
  for (const count of [0, 1, 2, 3]) {
    const { values } = effectiveConfiguration(launcherRegistry, [{
      ...launcherTarget, revision: 1, values: { [recommendationKey]: String(count) },
    }]);
    const tags = recommendationTags(recommendationLevel(values[recommendationKey]));
    assert.equal(tags.length, count);
    assert.ok(tags.every(tag => tag.hot));
  }
  assert.throws(() => effectiveConfiguration(launcherRegistry, [{
    ...launcherTarget, revision: 1, values: { [recommendationKey]: "4" },
  }]));
});
