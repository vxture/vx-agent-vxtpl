"use client";

import { SegmentedControl, ShellPanelControlRow, useContentWidth, useTheme } from "../ds";

export function DisplayPreferences() {
  const { mode, density, fontSize, setMode, setDensity, setFontSize } = useTheme();
  const width = useContentWidth();
  return (
    <div className="flex w-full flex-col gap-xs">
      <ShellPanelControlRow label="主题" icon="sun">
        <SegmentedControl variant="preference" fill ariaLabel="主题" value={mode} onChange={setMode}
          items={[{ value: "system", label: "系统" }, { value: "light", label: "浅色" }, { value: "dark", label: "深色" }]} />
      </ShellPanelControlRow>
      <ShellPanelControlRow label="密度" icon="rows">
        <SegmentedControl variant="preference" fill ariaLabel="密度" value={density} onChange={setDensity}
          items={[{ value: "compact", label: "紧凑" }, { value: "default", label: "默认" }, { value: "comfortable", label: "宽松" }]} />
      </ShellPanelControlRow>
      <ShellPanelControlRow label="字号" icon="text-t">
        <SegmentedControl variant="preference" fill ariaLabel="字号" value={fontSize} onChange={setFontSize}
          items={[{ value: "small", label: "较小" }, { value: "default", label: "默认" }, { value: "large", label: "较大" }]} />
      </ShellPanelControlRow>
      <ShellPanelControlRow label="内容宽度" icon="content-width">
        <SegmentedControl variant="preference" fill ariaLabel="内容宽度" value={width.value} onChange={width.setValue}
          items={[{ value: "narrow", label: "窄屏" }, { value: "default", label: "默认" }, { value: "wide", label: "宽屏" }]} />
      </ShellPanelControlRow>
    </div>
  );
}
