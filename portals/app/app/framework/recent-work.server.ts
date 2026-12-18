/**
 * Binds the product's work source to the shared workspace pages.
 * @package @vxtpl/app
 * @layer Application
 * @category Configuration
 * @author AI-Generated
 * @date 2026-11-26
 */

import { readRecentWork as readLiveWork, readWorkRecord as readLiveRecord } from "../game/recent-work.server";
import { displayWorkItems, displayWorkResult, localDisplayAllowed, sampleMode } from "./local-display-samples";
import type { WorkRecordResult, WorkResult } from "./recent-work";

export async function readRecentWork(limit: number, offset = 0, mode?: string): Promise<WorkResult & { displaySample?: boolean }> {
  if (!localDisplayAllowed() || mode === "live") return readLiveWork(limit, offset);
  const chosen = sampleMode(mode);
  if (chosen) return { ...displayWorkResult(chosen, limit, offset), displaySample: true };
  const result = await readLiveWork(limit, offset);
  if (offset > 0) {
    const first = await readLiveWork(1);
    if (first.status === "ready" && first.items.length > 0) return result;
  }
  return result.status === "ready" && result.items.length > 0 ? result
    : { ...displayWorkResult("full", limit, offset), displaySample: true };
}

export async function readWorkRecord(id: string): Promise<WorkRecordResult & { displaySample?: boolean }> {
  if (localDisplayAllowed() && id.startsWith("sample-work-")) {
    const item = displayWorkItems().find(item => item.id === id);
    return item ? { status: "ready", item, displaySample: true } : { status: "missing" };
  }
  return readLiveRecord(id);
}
