"use client";

import type { DataTableColumn } from "@vxture/design-system";
import { Banner, DataTable, EmptyState, StatusBadge, ViewHeader } from "@vxture/design-system";
import { ListPageTemplate } from "../framework/page-templates";
import type { WorkforceDirectory } from "../product-host/plane-host";

type Member = Extract<WorkforceDirectory, { state: "ready" }>["members"][number];
const columns: readonly DataTableColumn<Member>[] = [
  { id: "name", header: "成员", cell: member => member.displayName ?? "未设置显示名" },
  { id: "role", header: "平台角色", cell: member => member.role === "owner" ? "管理员" : "成员" },
  { id: "status", header: "状态", cell: member => <StatusBadge tone={member.effective ? "success" : "neutral"}>
    {member.effective ? "有效" : "未生效"}
  </StatusBadge> },
];

export function OperationsMembers({ directory }: { directory: WorkforceDirectory }) {
  return <ListPageTemplate header={<ViewHeader title="运营权限" description="查看当前产品的平台成员和角色。" />}
    table={directory.state === "ready" ? <DataTable rows={directory.members} columns={columns} rowKey={member => member.subject}
      empty={<EmptyState title="当前没有可显示的成员" />} /> : <EmptyState variant="inline"
      title={directory.state === "denied" ? "当前账号没有成员目录读取权限" : "暂时无法读取成员目录"} />}
    footer={<Banner title="本地角色与授权变更 · 规划中" description="完成本地角色、授权变更和审计接口接线后开放管理。" />} />;
}
