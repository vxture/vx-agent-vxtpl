"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, EmptyState, Icon,
  SegmentedControl, ShellPanelRow, Stack, StatusBadge } from "@vxture/design-system";
import type { ConsultationAnswer, RetrievalStatus } from "./contracts";

export type TurnView = "sources" | "tasks";

const statusText: Record<RetrievalStatus, string> = {
  found: "已找到来源", empty: "无匹配来源", unavailable: "暂不可用",
  denied: "无读取权限", not_configured: "未绑定知识服务", skipped: "未检索",
};
const sourceLabels = {
  knowledge: { name: "KARDA 知识库", icon: "book-open" },
  web: { name: "公开网页", icon: "globe" },
} as const;

export function TurnDetails({ answer, view, turnIndex, citation, focusCitation, completed, onViewChange, onTaskChange }: {
  answer?: ConsultationAnswer;
  view: TurnView;
  turnIndex: number;
  citation?: string;
  focusCitation: (node: HTMLDivElement | null) => void;
  completed: readonly string[];
  onViewChange: (view: TurnView) => void;
  onTaskChange: (key: string, checked: boolean) => void;
}) {
  const doneCount = answer?.gaps.filter((_, index) => completed.includes(`${turnIndex}:${index}`)).length ?? 0;

  return <Stack gap="md" className="min-w-0">
    <SegmentedControl ariaLabel="关联信息视图" variant="preference" fill value={view} onChange={onViewChange}
      items={[
        { value: "sources", label: "关联资料", icon: "book-open", count: answer?.sources.length },
        { value: "tasks", label: "相关任务", icon: "list-checks", count: answer?.gaps.length },
      ]} />
    {!answer ? <EmptyState icon={view === "sources" ? "book-open" : "list-checks"} variant="inline"
      title={view === "sources" ? "暂无关联资料" : "暂无相关任务"} /> : view === "sources" ? <>
      <div className="flex flex-wrap items-center justify-between gap-xs text-body-small text-muted-foreground">
        <span>第 {turnIndex + 1} 轮</span>
        <span>{answer.sources.length} 条来源</span>
      </div>
      <Card className="min-w-0 gap-0 py-2xs">
        {(["knowledge", "web"] as const).map(kind => <ShellPanelRow key={kind} icon={sourceLabels[kind].icon}
          label={sourceLabels[kind].name} value={statusText[answer.retrieval[kind]]} chevron={false} />)}
      </Card>
      <Stack gap="sm">
        {answer.sources.map(source => <Card key={`${turnIndex}:${source.id}`} tabIndex={-1}
          ref={citation === source.id ? focusCitation : undefined}
          className={citation === source.id ? "min-w-0 gap-sm py-md ring-1 ring-primary" : "min-w-0 gap-sm py-md"}>
          <CardHeader className="gap-sm px-md">
            <div className="flex min-w-0 items-center gap-sm">
              <span className="grid size-control-md shrink-0 place-items-center rounded-md bg-primary-muted text-primary-text">
                <Icon name={sourceLabels[source.kind].icon} size="default" />
              </span>
              <div className="min-w-0 flex-1">
                <CardDescription>{sourceLabels[source.kind].name}</CardDescription>
                <CardTitle>{source.title}</CardTitle>
              </div>
              <StatusBadge tone={citation === source.id ? "info" : "neutral"}>{source.id}</StatusBadge>
            </div>
          </CardHeader>
          <CardContent className="px-md">
            <Stack gap="sm">
              <p className="text-body-small wrap-anywhere whitespace-pre-wrap">{source.excerpt}</p>
              {source.location && <p className="text-label-small text-muted-foreground wrap-anywhere">{source.location}</p>}
              {source.links.map((link, index) => <ShellPanelRow key={link} href={link} newTab icon="external-link"
                label={source.links.length > 1 ? `打开原文 ${index + 1}` : "打开原文"} chevron={false} />)}
            </Stack>
          </CardContent>
        </Card>)}
      </Stack>
    </> : <>
      <div className="flex flex-wrap items-center justify-between gap-xs text-body-small text-muted-foreground">
        <span>第 {turnIndex + 1} 轮 · 待核对</span>
        <span>{doneCount}/{answer.gaps.length} 已核对</span>
      </div>
      {answer.gaps.length ? <Stack gap="sm">{answer.gaps.map((gap, index) => {
        const key = `${turnIndex}:${index}`;
        const done = completed.includes(key);
        return <Card key={key} className="min-w-0 gap-0 py-sm">
          <CardContent className="px-md">
            <label className="flex cursor-pointer items-start gap-sm">
              <Checkbox checked={done} aria-label={gap} onCheckedChange={checked => onTaskChange(key, checked)} />
              <span className="min-w-0 flex-1 wrap-anywhere text-body-small">{gap}</span>
              {done && <Icon name="check-circle" className="shrink-0 text-success-text" size="sm" />}
            </label>
          </CardContent>
        </Card>;
      })}</Stack> : <EmptyState icon="list-checks" variant="inline" title="本轮没有待核对项" />}
    </>}
  </Stack>;
}
