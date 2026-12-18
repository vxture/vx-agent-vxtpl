/**
 * Home monitoring status aggregation.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Tests
 * @author AI-Generated
 * @date 2026-11-28
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import type { Check } from "../platform-demo/types";
import { monitoringStatus } from "./home-monitoring";

const check = (state: Check["state"]): Check => ({ state, detail: state });

test("home monitoring only shows verified when every available provider is verified", () => {
  assert.equal(monitoringStatus([]), "waiting");
  assert.equal(monitoringStatus([check("verified"), check("waiting")]), "waiting");
  assert.equal(monitoringStatus([check("verified"), check("verified")]), "verified");
});

test("provider failures take precedence over partial verification", () => {
  assert.equal(monitoringStatus([check("verified"), check("blocked")]), "blocked");
  assert.equal(monitoringStatus([check("blocked"), check("unavailable")]), "unavailable");
});
