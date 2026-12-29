"use client";

import { useRef } from "react";
import {
  Banner, Button, Collapsible, CollapsibleContent, CollapsibleTrigger, EmptyState, FullscreenProvider, ShellFullscreenToggle, ShellPanelToolbar, useFullscreen,
} from "@vxture/design-system";
import { ButtonLink } from "../../../ds";
import { productRoutes } from "../../../framework/product-experience";

export default function CanvasSample() {
  return <FullscreenProvider><CanvasStage /></FullscreenProvider>;
}

function CanvasStage() {
  const stage = useRef<HTMLElement>(null);
  const { isFullscreen, targetId } = useFullscreen();
  const focused = isFullscreen && targetId === "framework-map-canvas";

  return (
    <section ref={stage} className={`flex h-full min-h-0 min-w-0 flex-col bg-background${focused ? " vx-fullscreen-active" : ""}`}
      aria-label="Map canvas">
      <Collapsible>
        <ShellPanelToolbar variant="workspace" level={1} title="Map workspace" actions={<>
          <CollapsibleTrigger render={<Button type="button" size="sm" variant="ghost" />}>View information</CollapsibleTrigger>
          <ShellFullscreenToggle targetId="framework-map-canvas" mode="pseudo"
            getTargetElement={() => stage.current} enterLabel="Focus mode" exitLabel="Restore canvas controls" />
        </>} />
        <CollapsibleContent>
          <div className="p-md"><Banner title="Default view" description="The full-width stage hosts the product map and its tools."
            action={<ButtonLink href={productRoutes.frameworks} size="sm" variant="ghost">Framework catalogue</ButtonLink>} /></div>
        </CollapsibleContent>
      </Collapsible>
      <div className="grid min-h-0 flex-1 place-items-center overflow-auto bg-muted p-md">
        <EmptyState variant="inline" icon="map-pin" title="No map configured" />
      </div>
    </section>
  );
}
