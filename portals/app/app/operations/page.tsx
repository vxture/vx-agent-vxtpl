import { headers } from "next/headers";
import { BRAND } from "@vxtpl/shared/brand";
import { gateFailure } from "../access/destination";
import { ButtonLink, Card, CardContent, CardDescription, CardHeader, CardTitle, Grid, Stack, StatusBadge, ViewHeader } from "../ds";
import { readWorkforceEntryGate } from "./entry-access";
import { OperationsEntry } from "./operations-entry";
import "@vxturestudio/app-framework/styles/gates.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: `ADMIN · 产品运营 · ${BRAND.displayName}`,
  icons: { icon: "/favicon-operations.ico" },
};

export default async function OperationsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [head, params] = await Promise.all([headers(), searchParams]);
  const gate = await readWorkforceEntryGate(head.get("cookie"));
  return <OperationsEntry gate={gate === "signin" ? gateFailure(params.result) ?? gate : gate}>
    {gate === null && (
      <Stack gap="lg">
        <ViewHeader title="运营概览" description="检查产品接入与运营授权。" />
        <Grid gap="md" className="grid-cols-1 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>平台接入</CardTitle>
              <CardDescription>打开后自动核验身份平台注册、运营准入与成员目录，并查看客户侧的验收入口。</CardDescription>
            </CardHeader>
            <CardContent><ButtonLink href="/operations/integration">查看平台接入</ButtonLink></CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>配置与审计</CardTitle>
              <CardDescription>产品配置管理、授权变更和审计记录查询。</CardDescription>
            </CardHeader>
            <CardContent><StatusBadge tone="neutral">规划中</StatusBadge></CardContent>
          </Card>
        </Grid>
      </Stack>
    )}
  </OperationsEntry>;
}
