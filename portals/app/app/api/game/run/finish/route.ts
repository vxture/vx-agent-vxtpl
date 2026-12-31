import { NextResponse } from "next/server";
import { isCallerError, resolveGameCaller } from "../../../../game/api-caller";
import { gameBestSummary } from "../../../../game/read-context";
import { getGameStore, type GameStore, type RunFinish, type RunOwner } from "../../../../game/store";
import { isValidScoreMs, outcomeForScore, scoreFitsWallClock, seasonOf } from "../../../../game/rules";

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  const caller = await resolveGameCaller();
  if (isCallerError(caller)) return NextResponse.json({ error: caller.error }, { status: caller.status });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json body" }, { status: 400 });
  }
  const raw = body as Record<string, unknown> | null;
  const runId = typeof raw?.runId === "string" ? raw.runId : null;
  const scoreMs = raw?.scoreMs;
  if (!runId) return NextResponse.json({ error: "runId is required" }, { status: 400 });
  if (!isValidScoreMs(scoreMs)) {
    return NextResponse.json({ error: "scoreMs must be an integer within the score ceiling" }, { status: 400 });
  }

  const store = getGameStore();
  const run = await store.getRun(runId);
  if (!run || run.workspaceId !== caller.workspaceId || run.sub !== caller.sub) {
    return NextResponse.json({ error: "run not found" }, { status: 404 });
  }
  const owner = { id: run.id, workspaceId: caller.workspaceId, sub: caller.sub };
  if (run.status === "started") {
    const finishedAt = new Date();
    if (!scoreFitsWallClock(scoreMs, run.startedAt, finishedAt)) {
      return NextResponse.json({ error: "score exceeds the observed run time" }, { status: 422 });
    }
    const result = { scoreMs, outcome: outcomeForScore(scoreMs), finishedAt };
    if (await store.finishRun(owner, result)) return finishReceipt(store, owner, result);
  }

  // A retry may race the original write. A matching score acknowledges that write.
  const saved = run.status === "finished" ? run : await store.getRun(runId);
  if (saved?.status === "finished" && saved.workspaceId === owner.workspaceId && saved.sub === owner.sub &&
      saved.scoreMs === scoreMs && saved.outcome && saved.finishedAt) {
    return finishReceipt(store, owner, { scoreMs, outcome: saved.outcome, finishedAt: saved.finishedAt });
  }
  return NextResponse.json({ error: "run already finished" }, { status: 409 });
}

async function finishReceipt(store: GameStore, owner: RunOwner, result: RunFinish) {
  const season = seasonOf(result.finishedAt);
  const [allTime, seasonal] = await Promise.allSettled([
    store.bestFinished(owner.workspaceId, owner.sub, 1),
    store.bestFinished(owner.workspaceId, owner.sub, 1, season.start),
  ]);
  const best = allTime.status === "fulfilled" ? allTime.value[0] : undefined;
  return NextResponse.json({
    outcome: result.outcome,
    scoreMs: result.scoreMs,
    ...(allTime.status === "fulfilled" ? { best: gameBestSummary(best) } : {}),
    ...(seasonal.status === "fulfilled" ? { seasonBest: gameBestSummary(seasonal.value[0]) } : {}),
    isPersonalBest: best?.id === owner.id,
  });
}
