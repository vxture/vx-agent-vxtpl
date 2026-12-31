import { canUseFeature, minTierFor } from "../entitlement/capability";
import { ctaFor, type Entitlement } from "../entitlement/types";
import type { GameCaller } from "./api-caller";
import { QUALIFY_MS, dailyRunCap, nextUtcMidnight, remainingRuns, seasonOf, utcDayStart } from "./rules";
import { getGameStore, type GameRunRow } from "./store";

export function gameBestSummary(run: GameRunRow | undefined) {
  return run?.scoreMs != null
    ? { scoreMs: run.scoreMs, achievedAt: run.finishedAt?.toISOString() ?? null }
    : null;
}

export async function readGameContext({ workspaceId, sub, entitlement }: Pick<GameCaller, "workspaceId" | "sub"> & {
  entitlement: Entitlement;
}) {
  const now = new Date();
  const store = getGameStore();
  const season = seasonOf(now);

  const cap = dailyRunCap(entitlement);
  const [usedToday, [best], [seasonBest]] = await Promise.all([
    store.countStartedSince(workspaceId, sub, utcDayStart(now)),
    store.bestFinished(workspaceId, sub, 1),
    store.bestFinished(workspaceId, sub, 1, season.start),
  ]);

  return {
    tier: entitlement.tier,
    cta: ctaFor(entitlement),
    qualifyMs: QUALIFY_MS,
    gates: {
      play: canUseFeature(entitlement, "game:play"),
      history: canUseFeature(entitlement, "game:history"),
      leaderboard: canUseFeature(entitlement, "game:leaderboard"),
      trend: canUseFeature(entitlement, "game:trend"),
    },
    requiredTiers: {
      unlimitedRuns: minTierFor("game:unlimited-runs"),
      history: minTierFor("game:history"),
      leaderboard: minTierFor("game:leaderboard"),
      trend: minTierFor("game:trend"),
    },
    quota: {
      cap, // -1 = unlimited
      usedToday,
      remaining: remainingRuns(cap, usedToday),
      resetsAt: nextUtcMidnight(now).toISOString(),
    },
    season: { key: season.key, label: season.label },
    best: gameBestSummary(best),
    seasonBest: gameBestSummary(seasonBest),
  };
}

export type GameContext = Awaited<ReturnType<typeof readGameContext>>;
