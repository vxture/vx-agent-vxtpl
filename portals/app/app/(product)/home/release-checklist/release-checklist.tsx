"use client";

import { useState } from "react";
import { Button, DataTable, DetailList, DetailRow, PanelCard, SectionHeader, Stack, StatusBadge, ViewHeader,
  type DataTableColumn } from "@vxture/design-system";
import { DetailPageTemplate } from "../../../framework/page-templates";

const checks = [
  { id: "links", title: "入口与链接", owner: "内容运营", result: "目录和站内链接已核对。", criterion: "帮助中心入口、目录和相关推荐均指向有效页面。", checked: true },
  { id: "roles", title: "权限与可见范围", owner: "产品运营", result: "已核对基础成员和管理员的可见内容。", criterion: "成员只能看到其角色可访问的帮助内容。", checked: true },
  { id: "mobile", title: "手机端阅读", owner: "体验验收", result: "390 px 视口下，长标题和正文均完整显示。", criterion: "390 px 视口内，标题可完整阅读，目录和正文无横向溢出。", checked: false },
  { id: "recovery", title: "旧链接兼容", owner: "产品运营", result: "三条历史链接均能打开新版条目并定位到对应段落。", criterion: "保留常用旧地址，跳转后还能定位到相关段落。", checked: false },
] as const;

type Check = (typeof checks)[number];
type CheckId = Check["id"];

function CheckStatus({ checked }: { checked: boolean }) {
  return <StatusBadge tone={checked ? "success" : "warning"} dot>{checked ? "已确认" : "待确认"}</StatusBadge>;
}

export function ReleaseChecklist() {
  const [selectedId, setSelectedId] = useState<CheckId>("mobile");
  const [confirmed, setConfirmed] = useState(() => new Set<CheckId>(checks.filter(check => check.checked).map(check => check.id)));
  const selected = checks.find(check => check.id === selectedId)!;
  const checked = confirmed.has(selectedId);
  const columns: readonly DataTableColumn<Check>[] = [
    { id: "check", header: "检查项", cell: row => (
      <Button variant={row.id === selectedId ? "secondary" : "ghost"} size="sm" aria-pressed={row.id === selectedId}
        aria-controls="release-check-details" onClick={() => setSelectedId(row.id)}>{row.title}</Button>
    ) },
    { id: "status", header: "状态", cell: row => <CheckStatus checked={confirmed.has(row.id)} /> },
  ];

  function toggleConfirmation() {
    setConfirmed(current => {
      const next = new Set(current);
      if (next.has(selectedId)) next.delete(selectedId);
      else next.add(selectedId);
      return next;
    });
  }

  return <DetailPageTemplate header={<ViewHeader title="发布检查" description="帮助中心更新 · 示例数据" />}
    aside={<section id="release-check-details" aria-label="检查详情" aria-live="polite">
      <PanelCard title={selected.title} icon="clipboard" action={<CheckStatus checked={checked} />}>
        <Stack gap="md">
          <DetailList labelWidth="compact">
            <DetailRow label="负责团队">{selected.owner}</DetailRow>
            <DetailRow label="通过条件">{selected.criterion}</DetailRow>
            <DetailRow label="检查记录">{selected.result}</DetailRow>
          </DetailList>
          <div><Button size="sm" variant={checked ? "outline" : "default"} onClick={toggleConfirmation}>
            {checked ? "撤回确认" : "标记已确认"}
          </Button></div>
        </Stack>
      </PanelCard>
    </section>}>
    <Stack gap="md">
      <SectionHeader title="检查清单" divider={false} action={<span role="status" className="text-body-small text-muted-foreground">
        已确认 {confirmed.size} / {checks.length}
      </span>} />
      <DataTable rows={checks} columns={columns} rowKey={row => row.id} />
    </Stack>
  </DetailPageTemplate>;
}
