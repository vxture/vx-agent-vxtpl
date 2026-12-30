import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { canUseFeature, minTierFor } from "../../../entitlement/capability";
import { isCallerError, resolveGameEntitledCaller } from "../../../game/api-caller";
import { getGameStore } from "../../../game/store";
import {
  dailyRunCap,
  nextUtcMidnight,
  remainingRuns,
} from "../../../game/rules";

// POST /api/game/run - start a challenge run. THIS is where the daily quota is
// spent: the row is inserted before the first bullet flies, so closing the tab
// mid-run cannot refund the attempt (the quota counts challenges, not
// finishes). Fail-closed: no entitled tier, no run.
export const dynamic = "force-dynamic";

export async function POST(): Promise<Response> {
  const caller = await resolveGameEntitledCaller();
  if (isCallerError(caller)) return NextResponse.json({ error: caller.error }, { status: caller.status });

  const { entitlement } = caller;
  if (!canUseFeature(entitlement, "game:play")) {
    return NextResponse.json(
      { error: "no active subscription covers the challenge", cta: true },
      { status: 403 },
    );
  }

  const store = getGameStore();
  const cap = dailyRunCap(entitlement);
  const { run, usedToday, checkedAt } = await store.startRun({
    workspaceId: caller.workspaceId,
    sub: caller.sub,
    seed: randomBytes(8).toString("hex"),
  }, cap);
  const remaining = remainingRuns(cap, usedToday);
  const quota = { cap, usedToday, remaining, resetsAt: nextUtcMidnight(checkedAt).toISOString() };
  if (!run) {
    return NextResponse.json(
      {
        error: "daily challenge quota exhausted",
        quota,
        requiredTier: minTierFor("game:unlimited-runs"),
      },
      { status: 429 },
    );
  }

  return NextResponse.json({
    runId: run.id,
    seed: run.seed,
    quota,
  });
}
