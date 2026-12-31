import { defineConfigurationRegistry } from "@vxturestudio/app-framework/contracts";
import { productExperience, productRoutes } from "../framework/product-experience";

export const hasLauncherRecommendation = productExperience.example?.href === productRoutes.play;
export const launcherTarget = { level: "product", scope: "launcher" } as const;
export const launcherConfigurationPath = "/api/operations/configuration/launcher";
export const recommendationKey = "launcher.emberstorm.recommendation";
export type RecommendationLevel = 0 | 1 | 2 | 3;
export const defaultRecommendation = 2;
export const launcherRegistry = defineConfigurationRegistry({
  revision: "launcher-v1",
  definitions: {
    [recommendationKey]: {
      type: "enum", default: String(defaultRecommendation), options: ["0", "1", "2", "3"], merge: "replace",
      layers: ["product"], consumer: "launcher", timing: "display",
    },
  },
});

export function recommendationLevel(value: unknown): RecommendationLevel {
  switch (value) {
    case "0": return 0;
    case "1": return 1;
    case "3": return 3;
    default: return defaultRecommendation;
  }
}

export function recommendationTags(level: RecommendationLevel) {
  return Array.from({ length: level }, (_, index) => ({ key: `recommendation-${index + 1}`, label: "", hot: true }));
}
