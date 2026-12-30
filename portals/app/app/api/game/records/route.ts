import { NextResponse } from "next/server";
import { canUseFeature, minTierFor } from "../../../entitlement/capability";
import { isCallerError, resolveGameEntitledCaller } from "../../../game/api-caller";
import { getGameStore, type GameRunRow } from "../../../game/store";
import { TOP_PIN_COUNT, dailyTrend, historyWindowFor, seasonOf } from "../../../game/rules";

// Return the caller's personal records within the current season and tier limits.
export const dynamic = "force-dynamic";

// Pro's raw-list cap. The window is the season; an unbounded player could hold
// thousands of rows and the LIST is for reading, the trend for the shape.
const RECENT_MAX = 100;

function runJson(r: GameRunRow) {
  return {
    scoreMs: r.scoreMs,
    outcome: r.outcome,
    playedAt: r.startedAt.toISOString(),
  };
}

export async function GET(): Promise<Response> {
  const caller = await resolveGameEntitledCaller();
  if (isCallerError(caller)) return NextResponse.json({ error: caller.error }, { status: caller.status });

  const { entitlement } = caller;
  const window = historyWindowFor(entitlement);

  if (window.kind === "none") {
    return NextResponse.json({
      allowed: false,
      requiredTier: minTierFor("game:history"),
      requiredTierForTrend: minTierFor("game:trend"),
    });
  }

  // The podium, recent records and trend use the same season boundary.
  const store = getGameStore();
  const season = seasonOf(new Date());
  const top = await store.bestFinished(caller.workspaceId, caller.sub, TOP_PIN_COUNT, season.start);

  let recent: GameRunRow[];
  if (window.kind === "last10") {
    recent = await store.recentFinished(caller.workspaceId, caller.sub, {
      since: season.start,
      limit: window.limit,
    });
  } else {
    recent = await store.recentFinished(caller.workspaceId, caller.sub, {
      since: season.start,
      limit: RECENT_MAX,
    });
  }

  const trendAllowed = canUseFeature(entitlement, "game:trend");
  let trend = null;
  if (trendAllowed) {
    // Unbounded on purpose: the trend aggregates EVERY run in the season,
    // not just the RECENT_MAX the list shows.
    const all = await store.recentFinished(caller.workspaceId, caller.sub, { since: season.start });
    trend = dailyTrend(
      all
        .filter((r) => r.scoreMs != null && r.finishedAt != null)
        .map((r) => ({ scoreMs: r.scoreMs!, at: r.finishedAt! })),
    );
  }

  return NextResponse.json({
    allowed: true,
    window,
    season: {
      key: season.key,
      label: season.label,
      startsAt: season.start.toISOString(),
      endsAt: season.end.toISOString(),
    },
    top: top.map(runJson),
    recent: recent.map(runJson),
    trend,
    trendAllowed,
    requiredTierForTrend: minTierFor("game:trend"),
  });
}
