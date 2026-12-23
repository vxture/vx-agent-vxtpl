/**
 * Product-independent work-card data and query results.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Model
 * @author AI-Generated
 * @date 2026-11-25
 */

import type { RecentWorkItem as FrameworkWorkItem } from "@vxturestudio/app-framework/contracts";
import { productRoutes } from "./product-experience";

export interface RecentWorkItem {
  id: string;
  updatedAt: string;
  title: string;
  kind: string;
  description?: string;
  owner?: { name: string; picture?: string | null };
  status: { label: string; tone: "success" | "neutral" };
  progress?: {
    label: string;
    percent: number;
    stages: { label: string; state: "complete" | "current" | "pending" }[];
  };
}

type WorkFailure = "unavailable" | "locked" | "anonymous";
export type WorkResult =
  | { status: "ready"; items: RecentWorkItem[]; more: boolean }
  | { [Status in WorkFailure]: { status: Status } }[WorkFailure];
export type WorkRecordResult =
  | { status: "ready"; item: RecentWorkItem }
  | { status: "unavailable" | "missing" };

export const ALL_WORK_PAGE_SIZE = 12;
export const HOME_WORK_LIMIT = 6;

export function toFrameworkWorkItem({ progress, ...item }: RecentWorkItem): FrameworkWorkItem & { href: string } {
  return {
    ...item,
    href: `${productRoutes.work}/${encodeURIComponent(item.id)}`,
    ...(progress && { progress: { ...progress, stages: progress.stages.map(stage => ({ ...stage, id: stage.label })) } }),
  };
}
