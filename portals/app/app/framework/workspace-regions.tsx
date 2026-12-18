"use client";
import { usePathname } from "next/navigation";
import { WorkspaceRegionsFrame, type WorkspaceRegionsProps } from "./workspace-regions-frame";
export type { WorkspaceRegion } from "./workspace-regions-frame";

/** Next adapter; the responsive composition itself has no router dependency. */
export function WorkspaceRegions(props: WorkspaceRegionsProps) {
  const pathname = usePathname();
  return <WorkspaceRegionsFrame {...props} navigationKey={pathname} />;
}
