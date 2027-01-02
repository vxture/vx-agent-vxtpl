import type { ComponentProps } from "react";
import type { IconName } from "@vxture/design-system";
import type { WorkspaceHomePage } from "./page-templates";
import type { RecentWorkItem } from "./recent-work";

export type ExamplePresentation = {
  settings?: {
    id: string;
    label: string;
    description: string;
    icon: IconName;
    rows: readonly (readonly [string, string])[];
  };
  homeMetrics?: (work: readonly RecentWorkItem[]) => ComponentProps<typeof WorkspaceHomePage>["metrics"];
};

export { examplePresentation } from "../game/presentation";
