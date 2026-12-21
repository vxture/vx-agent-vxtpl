import { ButtonLink, Card, Stack, StatusBadge, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, ViewHeader } from "../../ds";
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
    <Stack gap="md">
      <ViewHeader title="Entitlement gating matrix"
        description={(
          <span className="verification-description">
            Offline demonstration of the C2 gating and CTA rules (product_220 section 3). UI gate ={" "}
            <code>tier != null</code>; data gate = <code>tier != null || bundled</code>.
          </span>
        )}
      />
      <Card className="gap-0 p-0">
        <Table aria-label="Subscription tiers and access rules">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Status (bundled)</TableHead>
              <TableHead scope="col">UI access</TableHead>
              <TableHead scope="col">Data access</TableHead>
              <TableHead scope="col">CTA</TableHead>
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
      </Card>
      <nav className="flex flex-wrap gap-xs" aria-label="Related diagnostics">
        <ButtonLink href="/status" variant="ghost" size="sm">Integration status</ButtonLink>
        <ButtonLink href="/chat/verification" variant="ghost" size="sm">Chat capability verification</ButtonLink>
      </nav>
    </Stack>
  );
}
