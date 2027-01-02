"use client";

import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import {
  Drawer, Icon, ScrollArea, ShellContentRegion, ShellIconButton, ShellPanelDock,
  ShellPanelToolbar, ShellSidebarFrame, useMediaQuery,
} from "@vxture/design-system";

type Side = "left" | "right";

const workspaceToolbar = "[&>:is(h1,h2)]:max-w-none! [&>:is(h1,h2)]:shrink!";

type SidePane = {
  title: string;
  icon: ComponentProps<typeof Icon>["name"];
  label: string;
  expandLabel: string;
  collapseLabel: string;
  closeLabel: string;
  content: ReactNode;
};

type MainPane = {
  title: ReactNode;
  titleAside?: ReactNode;
  actions?: ReactNode;
  label: string;
  content: ReactNode;
};

export function useThreePaneWorkspace() {
  const desktop = useMediaQuery("(min-width: 1024px)");
  const [docked, setDocked] = useState({ left: true, right: true });
  const [drawer, setDrawer] = useState<Side | null>(null);

  useEffect(() => {
    if (desktop) setDrawer(null);
  }, [desktop]);

  const dismissDrawer = useCallback((side: Side) => {
    setDrawer(current => current === side ? null : current);
  }, []);

  const setPanelOpen = useCallback((side: Side, open: boolean) => {
    if (desktop) setDocked(current => current[side] === open ? current : { ...current, [side]: open });
    else if (open) setDrawer(side);
    else dismissDrawer(side);
  }, [desktop, dismissDrawer]);

  return { desktop, docked, drawer, setPanelOpen, dismissDrawer };
}

export function ThreePaneWorkspace({ panels, left, main, right }: {
  panels: ReturnType<typeof useThreePaneWorkspace>;
  left: SidePane;
  main: MainPane;
  right: SidePane;
}) {
  const { desktop, docked, drawer, setPanelOpen } = panels;
  const leftToggle = useRef<HTMLButtonElement>(null);
  const rightToggle = useRef<HTMLButtonElement>(null);
  const leftClose = useRef<HTMLButtonElement>(null);
  const rightClose = useRef<HTMLButtonElement>(null);

  function toggle(side: Side, open: boolean) {
    setPanelOpen(side, open);
    if (!desktop) return;
    const target = side === "left" ? (open ? leftClose : leftToggle) : (open ? rightClose : rightToggle);
    requestAnimationFrame(() => target.current?.focus({ preventScroll: true }));
  }

  const leftSurface = "bg-(--surface-3) dark:bg-background";
  const rightExpand = (!desktop || !docked.right) && <ShellIconButton ref={rightToggle}
    icon="sidebar" iconClassName="-scale-x-100" label={right.expandLabel}
    onClick={() => toggle("right", true)} />;

  return <div className="flex h-full min-h-0 min-w-0" data-slot="three-pane-workspace">
    {desktop && <ShellSidebarFrame mode="expanded"
      className={`overflow-clip duration-base! ${leftSurface} ${docked.left ? "" : "w-0!"}`}>
      <aside aria-label={left.label} aria-hidden={!docked.left} inert={!docked.left}
        className={`flex w-sidebar-expanded min-h-0 flex-1 flex-col border-e border-stroke-subtle transition-opacity duration-fast motion-reduce:transition-none ${docked.left ? "" : "opacity-0"}`}>
        <SidePaneBody pane={left} close={<ShellIconButton ref={leftClose} icon="sidebar"
          label={left.collapseLabel} onClick={() => toggle("left", false)} />} />
      </aside>
    </ShellSidebarFrame>}
    <section aria-label={main.label} className="flex min-h-0 min-w-0 flex-1 flex-col bg-card">
      <ShellPanelToolbar title={main.title} titleAside={main.titleAside} level={1} variant="workspace"
        className={workspaceToolbar}
        lead={(!desktop || !docked.left) && <ShellIconButton ref={leftToggle} icon="sidebar"
          label={left.expandLabel} onClick={() => toggle("left", true)} />}
        actions={(main.actions || rightExpand) && <>{main.actions}{rightExpand}</>} />
      {main.content}
    </section>
    {desktop && <ShellPanelDock open={docked.right} aria-label={right.label}>
      <SidePaneBody pane={right} close={<ShellIconButton ref={rightClose} icon="x"
        label={right.collapseLabel} onClick={() => toggle("right", false)} />} />
    </ShellPanelDock>}
    {!desktop && <>
      <Drawer open={drawer === "left"} side="left" title={left.label} closeLabel={left.closeLabel}
        onClose={() => setPanelOpen("left", false)} className={leftSurface}>{left.content}</Drawer>
      <Drawer open={drawer === "right"} title={right.label} closeLabel={right.closeLabel}
        onClose={() => setPanelOpen("right", false)}>{right.content}</Drawer>
    </>}
  </div>;
}

function SidePaneBody({ pane, close }: { pane: SidePane; close: ReactNode }) {
  return <>
    <ShellPanelToolbar variant="workspace" className={workspaceToolbar} title={
      <span className="flex items-center gap-2xs text-label-lg text-muted-foreground">
        <Icon name={pane.icon} size="sm" className="shrink-0" aria-hidden="true" />
        <span className="truncate">{pane.title}</span>
      </span>
    } actions={close} />
    <ScrollArea className="min-h-0 flex-1" scrollbarAppearance="hint">
      <ShellContentRegion>{pane.content}</ShellContentRegion>
    </ScrollArea>
  </>;
}
