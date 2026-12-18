/**
 * Explicit display fixtures, never platform authorization or execution results.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Fixtures
 * @author AI-Generated
 * @date 2026-11-30
 */
import type { RecentWorkItem, WorkResult } from "./recent-work";
import type { HomeMonitoring } from "./home-monitoring";

export function localDisplayAllowed(env: Record<string, string | undefined> = process.env): boolean {
  return env.NODE_ENV === "development" && (!env.DEPLOY_STAGE || env.DEPLOY_STAGE === "dev")
    && env.VXTPL_DESIGN_CHECK !== "1";
}

export const SAMPLE_MODES = ["full", "empty", "locked", "unavailable", "live"] as const;
export type SampleMode = typeof SAMPLE_MODES[number];
export function sampleMode(value?: string): SampleMode | undefined {
  return SAMPLE_MODES.find(mode => mode === value);
}

const subjects = [
  ["\u4ea7\u54c1\u8bbe\u8ba1\u89c4\u8303\u68b3\u7406", "\u8bbe\u8ba1\u6587\u6863", "\u6574\u7406\u9875\u9762\u7ed3\u6784\u3001\u7ec4\u4ef6\u548c\u4ea4\u4e92\u89c4\u8303\uff0c\u5f62\u6210\u53ef\u590d\u7528\u7684\u4ea7\u54c1\u57fa\u7ebf\u3002"],
  ["\u5ba2\u6237\u8bbf\u8c08\u4e0e\u9700\u6c42\u5206\u6790", "\u8c03\u7814\u62a5\u544a", "\u5f52\u7eb3\u5173\u952e\u573a\u666f\u3001\u7528\u6237\u75db\u70b9\u4e0e\u4e0b\u4e00\u9636\u6bb5\u4f18\u5148\u7ea7\u3002"],
  ["\u7f51\u9875\u6587\u6863\u6574\u7406\u4e0e\u8f6c\u6362", "\u6587\u6863\u5904\u7406", "\u5c06\u8d44\u6599\u6574\u7406\u4e3a\u7ed3\u6784\u5316\u6587\u6863\uff0c\u4fdd\u7559\u5f15\u7528\u548c\u7248\u672c\u8bf4\u660e\u3002"],
  ["\u5468\u5ea6\u8fd0\u8425\u590d\u76d8", "\u6570\u636e\u5206\u6790", "\u6c47\u603b\u8fd0\u8425\u6307\u6807\u548c\u53d8\u5316\u8d8b\u52bf\uff0c\u6574\u7406\u5f85\u529e\u4e8b\u9879\u3002"],
  ["\u667a\u80fd\u52a9\u624b\u65b9\u6848\u63a2\u7d22", "AI \u5bf9\u8bdd", "\u56f4\u7ed5\u77e5\u8bc6\u68c0\u7d22\u4e0e\u4efb\u52a1\u534f\u4f5c\u8ba8\u8bba\u4ea7\u54c1\u65b9\u6848\u3002"],
  ["Emberstorm \u00b7 20.0s", "\u6311\u6218\u8bb0\u5f55", "20 \u79d2\u8eb2\u907f\u6311\u6218\u5c55\u793a\u8bb0\u5f55\u3002"],
] as const;

export function displayWorkItems(): RecentWorkItem[] {
  const now = Date.now();
  return Array.from({ length: 16 }, (_, index) => {
    const [title, kind, description] = subjects[index % subjects.length]!;
    const percent = [65, 100, 35, 100, 15, 100][index % 6]!;
    const completed = percent === 100;
    return {
      id: `sample-work-${index + 1}`,
      title: index < 6 ? title : `${title} ${Math.floor(index / 6) + 1}`,
      kind, description,
      updatedAt: new Date(now - (index * 83 + 8) * 60_000).toISOString(),
      owner: { name: ["Stone", "\u6797\u7136", "\u9648\u6615"][index % 3]! },
      agent: { name: "小影", picture: "/ai-agent-32.png" },
      status: completed ? { label: "\u5df2\u5b8c\u6210", tone: "success" } : { label: "\u8fdb\u884c\u4e2d", tone: "neutral" },
      progress: { label: completed ? "\u6210\u679c\u5df2\u6574\u7406" : "\u5f85\u7ee7\u7eed\u5b8c\u5584", percent,
        stages: ["\u51c6\u5907", "\u5206\u6790", "\u751f\u6210", "\u590d\u6838"].map((label, i) => ({ label,
          state: percent >= (i + 1) * 25 ? "complete" : percent >= i * 25 ? "current" : "pending" })),
      },
    };
  });
}

export function displayWorkResult(mode: SampleMode, limit: number, offset = 0): WorkResult {
  if (mode === "locked" || mode === "unavailable") return { status: mode };
  const items = mode === "empty" ? [] : displayWorkItems();
  return { status: "ready", items: items.slice(offset, offset + limit), more: offset + limit < items.length };
}

export function displayMonitoring(): HomeMonitoring {
  return { checkedAt: new Date().toISOString(), checks: {
    atlas: { state: "verified", detail: "\u5c55\u793a\u6837\u672c\uff1a\u63a8\u7406\u670d\u52a1\u53ef\u7528\u72b6\u6001\uff0c\u672a\u53d1\u8d77\u771f\u5b9e\u8c03\u7528" },
    runos: { state: "waiting", detail: "\u5c55\u793a\u6837\u672c\uff1a\u80fd\u529b\u76ee\u5f55\u5f85\u66f4\u65b0\u72b6\u6001" },
    provisioning: { state: "blocked", detail: "\u5c55\u793a\u6837\u672c\uff1a\u4e00\u9879\u6570\u636e\u6e90\u7b49\u5f85\u7ba1\u7406\u5458\u5b8c\u6210\u914d\u7f6e" },
  } };
}
