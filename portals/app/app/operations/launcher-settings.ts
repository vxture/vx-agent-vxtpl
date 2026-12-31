import { defineConfigurationRegistry, type ConfigurationValues } from "@vxturestudio/app-framework/contracts";
import type { ProductLauncherGroup } from "@vxturestudio/app-framework/shell/react";
import { productExperience, productRoutes } from "../framework/product-experience";

export type RecommendationLevel = 0 | 1 | 2 | 3;
type RecommendedSection = { id: string; label: string; key: string; defaultLevel: RecommendationLevel };

const sections: readonly RecommendedSection[] = [
  { id: "play", label: productExperience.example?.label ?? "Emberstorm", key: "launcher.emberstorm.recommendation", defaultLevel: 2 },
  { id: "consultation", label: "专业咨询", key: "launcher.consultation.recommendation", defaultLevel: 0 },
];
export const recommendedSections = sections.filter(({ id }) =>
  id !== "play" || productExperience.example?.href === productRoutes.play,
);

const levels = { "0": 0, "1": 1, "2": 2, "3": 3 } as const;

export const launcherTarget = { level: "product", scope: "launcher" } as const;
export const launcherConfigurationPath = "/api/operations/configuration/launcher";
export const launcherRegistry = defineConfigurationRegistry({
  // Keep the command revision for additive fields so existing receipts can be reconciled.
  revision: "launcher-v1",
  definitions: Object.fromEntries(sections.map(({ key, defaultLevel }) => [key, {
    type: "enum", default: String(defaultLevel), options: Object.keys(levels), merge: "replace",
    layers: ["product"], consumer: "launcher", timing: "display",
  }])),
});

export type LauncherRecommendations = Readonly<Partial<Record<string, RecommendationLevel>>>;

export function launcherRecommendations(values?: ConfigurationValues): LauncherRecommendations {
  return Object.fromEntries(sections.map(({ id, key, defaultLevel }) => {
    const value = values?.[key];
    return [id, typeof value === "string" && Object.hasOwn(levels, value) ? levels[value as keyof typeof levels] : defaultLevel];
  }));
}

export function applyLauncherRecommendations(groups: readonly ProductLauncherGroup[], recommendations: LauncherRecommendations) {
  return groups.map(group => ({
    ...group,
    items: group.items.map(item => {
      const level = recommendations[item.key];
      return level ? { ...item, tags: Array.from({ length: level }, (_, index) => ({
        key: `recommendation-${index + 1}`, label: "", hot: true,
      })) } : item;
    }),
  }));
}
