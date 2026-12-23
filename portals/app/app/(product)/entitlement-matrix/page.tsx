import { ButtonLink, Card, StatusBadge, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, ViewHeader } from "../../ds";
import { ListPageTemplate } from "../../framework/page-templates";
import { TIERS, SUBSCRIPTION_STATUSES, hasProductAccess, hasDataAccess, ctaFor } from "../../entitlement/types";
import type { Tier, SubscriptionStatus } from "../../entitlement/types";
import { makeEntitlement } from "../../entitlement/resolver";
import "../../styles/verification.css";

// Subscription-tier verification (product_240 section 7): the five tiers x six
// statuses (plus the null / bundled-only edge cases) with their gate + CTA
// outcomes. Pure functions, fully offline - no platform, no session.
export const dynamic = "force-static";

interface Row {
  label: string;
  tier: Tier | null;
  status: SubscriptionStatus | null;
  bundled: boolean;
}

interface Group {
  heading: string;
  rows: Row[];
}

/**
 * Grouped by tier, one `tbody` each.
 *
 * Thirty-two rows of `tier / status` reads as a wall: the tier repeats six times
 * running and the eye has to re-parse it on every line to find where one tier
 * ends. Hoisting it into a heading row leaves the first column carrying only
 * what actually varies within the group, which is the status.
 */
function groups(): Group[] {
  return [
    ...TIERS.map((tier) => ({
      heading: tier,
      rows: SUBSCRIPTION_STATUSES.map((status) => ({ label: status, tier, status, bundled: false })),
    })),
    {
      heading: "no subscription",
      rows: [
        { label: "never subscribed", tier: null, status: null, bundled: false },
        { label: "bundled only (no direct purchase)", tier: null, status: null, bundled: true },
      ],
    },
  ];
}

// A denied gate is the expected outcome for most of this matrix, not a fault, so
// "no" stays neutral - a danger tone here would paint the correct rules red.
function yesNo(b: boolean) {
  return (
    <StatusBadge tone={b ? "success" : "neutral"} dot>
      {b ? "yes" : "no"}
    </StatusBadge>
  );
}

export default function EntitlementMatrixPage() {
  const data = groups().map((g) => ({
    ...g,
    rows: g.rows.map((r) => {
      const e = makeEntitlement("ws_demo", "vxtpl", { tier: r.tier, status: r.status, bundled: r.bundled });
      return { ...r, productAccess: hasProductAccess(e), dataAccess: hasDataAccess(e), cta: ctaFor(e) };
    }),
  }));
  return (
    <ListPageTemplate header={<ViewHeader title="权益规则"
      description="查看不同套餐和订阅状态对应的产品准入、数据权限与恢复操作。" />}
      table={<Card className="gap-0 p-0">
        <Table aria-label="订阅档位和权限规则">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">订阅状态</TableHead>
              <TableHead scope="col">产品准入</TableHead>
              <TableHead scope="col">数据权限</TableHead>
              <TableHead scope="col">恢复操作</TableHead>
            </TableRow>
          </TableHeader>
          {data.map(group => (
            <TableBody key={group.heading}>
              <TableRow>
                <TableHead colSpan={4} scope="rowgroup" className="bg-muted text-foreground">{group.heading}</TableHead>
              </TableRow>
              {group.rows.map(row => (
                <TableRow key={row.label}>
                  <TableCell>{row.label}{row.bundled ? " [bundled]" : ""}</TableCell>
                  <TableCell>{yesNo(row.productAccess)}</TableCell>
                  <TableCell>{yesNo(row.dataAccess)}</TableCell>
                  <TableCell><code>{row.cta}</code></TableCell>
                </TableRow>
              ))}
            </TableBody>
          ))}
        </Table>
      </Card>}
      footer={<nav className="flex flex-wrap gap-xs" aria-label="相关诊断">
        <ButtonLink href="/status" variant="ghost" size="sm">接入状态</ButtonLink>
        <ButtonLink href="/chat/verification" variant="ghost" size="sm">对话能力验收</ButtonLink>
      </nav>}
    />
  );
}
