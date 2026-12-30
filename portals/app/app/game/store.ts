import { randomUUID } from "node:crypto";
import { prismaEnabled } from "../lib/db";
import { PrismaGameStore } from "./prisma-store";
import { remainingRuns, utcDayStart } from "./rules";

// Challenge-run persistence port (vxtpl_game.run, incr/0001). Same shape as the
// usage and provisioning stores: in-memory on the offline path, Prisma-backed
// when DATABASE_URL is set, with a test override hook.

export type RunStatus = "started" | "finished";
export type RunOutcome = "survived" | "hit";

export interface GameRunRow {
  id: string;
  workspaceId: string;
  sub: string;
  status: RunStatus;
  outcome: RunOutcome | null;
  scoreMs: number | null;
  seed: string;
  startedAt: Date;
  finishedAt: Date | null;
}

export interface LeaderboardRow {
  sub: string; // stays server-side; the API derives a call sign from it
  scoreMs: number;
  achievedAt: Date;
}

export type RunStart = Pick<GameRunRow, "workspaceId" | "sub" | "seed">;
export type RunOwner = Pick<GameRunRow, "id" | "workspaceId" | "sub">;
export type RunFinish = { outcome: RunOutcome; scoreMs: number; finishedAt: Date };
export type RunAdmission = { run: GameRunRow | null; usedToday: number; checkedAt: Date };

export interface GameStore {
  /** Insert the start-phase row. `startedAt` is the server clock (tests may pin it). */
  createRun(input: RunStart & { startedAt?: Date }): Promise<GameRunRow>;
  startRun(input: RunStart, cap: number): Promise<RunAdmission>;
  getRun(id: string): Promise<GameRunRow | null>;
  finishRun(owner: RunOwner, patch: RunFinish): Promise<boolean>;
  /** Started runs (any status) since a moment - the daily quota counts these. */
  countStartedSince(workspaceId: string, sub: string, since: Date): Promise<number>;
  /** Finished runs, newest first, optionally windowed and capped.
   * THE SEASON ANCHOR IS finished_at, everywhere (owner decision
   * 2026-09-01): membership in a window - here, on bestFinished and on the
   * leaderboard - is judged by when the run FINISHED, one anchor for every
   * season-scoped stat. A run straddling a boundary belongs to the season
   * it finished in. */
  recentFinished(
    workspaceId: string,
    sub: string,
    opts: { limit?: number; offset?: number; since?: Date },
  ): Promise<GameRunRow[]>;
  /** Best finished runs (score desc, earlier finish wins a tie). `since`
   * windows it (season best = same query from the quarter start). */
  bestFinished(workspaceId: string, sub: string, n: number, since?: Date): Promise<GameRunRow[]>;
  /** Global board: each player's single best finished run, best first.
   * `since` windows it (season board = the same query windowed to the
   * current quarter; absent = all-time). */
  leaderboard(n: number, since?: Date): Promise<LeaderboardRow[]>;
}

export class InMemoryGameStore implements GameStore {
  private rows = new Map<string, GameRunRow>();

  private insertRun(input: RunStart & { startedAt?: Date }): GameRunRow {
    const row: GameRunRow = {
      id: randomUUID(),
      workspaceId: input.workspaceId,
      sub: input.sub,
      status: "started",
      outcome: null,
      scoreMs: null,
      seed: input.seed,
      startedAt: input.startedAt ?? new Date(),
      finishedAt: null,
    };
    this.rows.set(row.id, row);
    return row;
  }

  async createRun(input: RunStart & { startedAt?: Date }): Promise<GameRunRow> {
    return this.insertRun(input);
  }

  async startRun(input: RunStart, cap: number): Promise<RunAdmission> {
    const checkedAt = new Date();
    const used = this.countStarts(input.workspaceId, input.sub, utcDayStart(checkedAt));
    if (remainingRuns(cap, used) === 0) return { run: null, usedToday: used, checkedAt };
    return { run: this.insertRun({ ...input, startedAt: checkedAt }), usedToday: used + 1, checkedAt };
  }

  async getRun(id: string): Promise<GameRunRow | null> {
    return this.rows.get(id) ?? null;
  }

  async finishRun(owner: RunOwner, patch: RunFinish): Promise<boolean> {
    const row = this.rows.get(owner.id);
    if (!row || row.workspaceId !== owner.workspaceId || row.sub !== owner.sub || row.status !== "started") return false;
    row.status = "finished";
    row.outcome = patch.outcome;
    row.scoreMs = patch.scoreMs;
    row.finishedAt = patch.finishedAt;
    return true;
  }

  async countStartedSince(workspaceId: string, sub: string, since: Date): Promise<number> {
    return this.countStarts(workspaceId, sub, since);
  }

  private countStarts(workspaceId: string, sub: string, since: Date): number {
    let n = 0;
    for (const r of this.rows.values()) {
      if (r.workspaceId === workspaceId && r.sub === sub && r.startedAt >= since) n++;
    }
    return n;
  }

  async recentFinished(
    workspaceId: string,
    sub: string,
    opts: { limit?: number; offset?: number; since?: Date },
  ): Promise<GameRunRow[]> {
    const out = [...this.rows.values()]
      .filter(
        (r) =>
          r.workspaceId === workspaceId &&
          r.sub === sub &&
          r.status === "finished" &&
          r.finishedAt != null &&
          (!opts.since || r.finishedAt >= opts.since),
      )
      .sort((a, b) => b.finishedAt!.getTime() - a.finishedAt!.getTime() || b.id.localeCompare(a.id));
    const offset = opts.offset ?? 0;
    return out.slice(offset, opts.limit === undefined ? undefined : offset + opts.limit);
  }

  async bestFinished(workspaceId: string, sub: string, n: number, since?: Date): Promise<GameRunRow[]> {
    return [...this.rows.values()]
      .filter(
        (r) =>
          r.workspaceId === workspaceId &&
          r.sub === sub &&
          r.status === "finished" &&
          r.scoreMs != null &&
          (!since || (r.finishedAt != null && r.finishedAt >= since)),
      )
      .sort(
        (a, b) =>
          b.scoreMs! - a.scoreMs! || (a.finishedAt?.getTime() ?? 0) - (b.finishedAt?.getTime() ?? 0),
      )
      .slice(0, n);
  }

  async leaderboard(n: number, since?: Date): Promise<LeaderboardRow[]> {
    const best = new Map<string, LeaderboardRow>();
    for (const r of this.rows.values()) {
      if (r.status !== "finished" || r.scoreMs == null || !r.finishedAt) continue;
      if (since && r.finishedAt < since) continue;
      const key = `${r.workspaceId}\u0000${r.sub}`;
      const cur = best.get(key);
      if (
        !cur ||
        r.scoreMs > cur.scoreMs ||
        (r.scoreMs === cur.scoreMs && r.finishedAt < cur.achievedAt)
      ) {
        best.set(key, { sub: r.sub, scoreMs: r.scoreMs, achievedAt: r.finishedAt });
      }
    }
    return [...best.values()]
      .sort((a, b) => b.scoreMs - a.scoreMs || a.achievedAt.getTime() - b.achievedAt.getTime())
      .slice(0, n);
  }
}

// Share fixture state across separately bundled Next.js routes.
interface GameStoreGlobal {
  __vxtplGameStore?: { override: GameStore | null; memo: GameStore | null };
}

function slot(): { override: GameStore | null; memo: GameStore | null } {
  const g = globalThis as GameStoreGlobal;
  g.__vxtplGameStore ??= { override: null, memo: null };
  return g.__vxtplGameStore;
}

export function getGameStore(): GameStore {
  const s = slot();
  if (s.override) return s.override;
  if (s.memo) return s.memo;
  s.memo = prismaEnabled() ? new PrismaGameStore() : new InMemoryGameStore();
  return s.memo;
}

export function setGameStore(next: GameStore | null): void {
  const s = slot();
  s.override = next;
  s.memo = null;
}
