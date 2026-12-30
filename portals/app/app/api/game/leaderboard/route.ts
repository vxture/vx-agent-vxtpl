import { NextResponse } from "next/server";
import { canUseFeature, minTierFor } from "../../../entitlement/capability";
import { isCallerError, resolveGameEntitledCaller } from "../../../game/api-caller";
import { getGameStore, type LeaderboardRow } from "../../../game/store";
import { LEADERBOARD_SIZE, QUALIFY_MS, callSign, seasonOf } from "../../../game/rules";

// Return season and all-time leaderboards with public call signs.
export const dynamic = "force-dynamic";

function entries(rows: LeaderboardRow[], callerSub: string) {
  return rows.map((r, i) => ({
    rank: i + 1,
    callSign: callSign(r.sub),
    scoreMs: r.scoreMs,
    qualified: r.scoreMs >= QUALIFY_MS,
    achievedAt: r.achievedAt.toISOString(),
    you: r.sub === callerSub,
  }));
}

export async function GET(): Promise<Response> {
  const caller = await resolveGameEntitledCaller();
  if (isCallerError(caller)) return NextResponse.json({ error: caller.error }, { status: caller.status });

  const { entitlement } = caller;
  if (!canUseFeature(entitlement, "game:leaderboard")) {
    return NextResponse.json({
      allowed: false,
      requiredTier: minTierFor("game:leaderboard"),
    });
  }

  const store = getGameStore();
  const season = seasonOf(new Date());
  const [seasonRows, allTimeRows, [me]] = await Promise.all([
    store.leaderboard(LEADERBOARD_SIZE, season.start),
    store.leaderboard(LEADERBOARD_SIZE),
    store.bestFinished(caller.workspaceId, caller.sub, 1),
  ]);

  return NextResponse.json({
    allowed: true,
    season: { key: season.key, label: season.label, endsAt: season.end.toISOString() },
    seasonEntries: entries(seasonRows, caller.sub),
    allTimeEntries: entries(allTimeRows, caller.sub),
    me: {
      callSign: callSign(caller.sub),
      bestMs: me?.scoreMs ?? null,
    },
  });
}
