"use client";

import { useEffect, useState } from "react";
import { Banner, ButtonLink, Card, CardContent, CardHeader, CardTitle, DetailList, DetailRow, Grid, Stack, StatusBadge, ViewHeader } from "../../ds";
import type { IntegrationStatus } from "../../lib/status";

// Integration-status dashboard (product_240 verification surface): at-a-glance
// view of all platform-integration config + live channel probes. Data comes from
// /api/status (non-secret only); channel probes are client-side. Gating (off/
// authed/public) is enforced by /api/status.

interface Probe {
  name: string;
  endpoint: string;
  status: string;
}
const CHANNELS: Omit<Probe, "status">[] = [
  { name: "health", endpoint: "/api/health" },
  { name: "C1 auth (session)", endpoint: "/auth/session" },
  { name: "C2 entitlement", endpoint: "/api/entitlement" },
];

// `.card h3` laid the status pill out beside the heading text; CardTitle is a
// bare heading, so the row those two form has to be stated at each use.
const TITLE_ROW = "flex flex-wrap items-center gap-xs";

function boolBadge(b: boolean | null | undefined) {
  const unknown = b === null || b === undefined;
  return (
    <StatusBadge tone={unknown ? "neutral" : b ? "success" : "danger"} dot>
      {unknown ? "n/a" : b ? "configured" : "not configured"}
    </StatusBadge>
  );
}

function Field({ k, v }: { k: string; v: React.ReactNode }) {
  return <DetailRow label={k}>{v}</DetailRow>;
}

function StatusDetails({ children }: { children: React.ReactNode }) {
  return <CardContent><DetailList labelWidth="compact">{children}</DetailList></CardContent>;
}

export default function StatusPage() {
  const [status, setStatus] = useState<IntegrationStatus | null>(null);
  const [gate, setGate] = useState<string | null>(null);
  const [probes, setProbes] = useState<Probe[]>(CHANNELS.map((c) => ({ ...c, status: "..." })));

  useEffect(() => {
    fetch("/api/status", { cache: "no-store" })
      .then(async (r) => {
        if (r.status === 404) return setGate("Status page is disabled (STATUS_PAGE=off).");
        if (r.status === 401) return setGate("Sign in to view the status page (STATUS_PAGE=authed).");
        setStatus((await r.json()) as IntegrationStatus);
      })
      .catch(() => setGate("status unavailable"));

    let cancelled = false;
    Promise.all(
      CHANNELS.map(async (c) => {
        try {
          const r = await fetch(c.endpoint, { cache: "no-store" });
          return { ...c, status: `HTTP ${r.status}` };
        } catch {
          return { ...c, status: "unreachable" };
        }
      }),
    ).then((res) => !cancelled && setProbes(res));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Stack gap="md">
      <ViewHeader
        title="Integration status"
        description={<span className="block max-w-[62ch]">Non-secret config presence + live channel probes across every platform-integration surface.</span>}
      />
      <Stack gap="md">
        {gate && <p className="text-muted-foreground">{gate}</p>}

        {status?.integrationConfigIncomplete && (
          <Banner
            tone="danger"
            title="Integration configuration incomplete"
            description={
              <span className="block max-w-[62ch]">
                Check the product OIDC client, platform API and Atlas URL before running live probes.
              </span>
            }
          />
        )}

        {status && (
          // Grid's `columns` is a fixed count; these cards claim a width and let
          // the viewport decide how many fit, which only the track list says.
          <Grid gap="md" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
            <Card>
              <CardHeader>
                <CardTitle>Identity</CardTitle>
              </CardHeader>
              <StatusDetails>
                <Field k="product" v={status.identity.productCode} />
                <Field k="build" v={status.identity.gitSha} />
                <Field k="env" v={status.identity.appEnv} />
              </StatusDetails>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className={TITLE_ROW}>
                  <StatusBadge tone={status.c1.enabled ? "success" : "warning"} dot>
                    {status.c1.enabled ? "on" : "off"}
                  </StatusBadge>
                  C1 - OIDC RP
                </CardTitle>
              </CardHeader>
              <StatusDetails>
                <Field k="issuer" v={status.c1.issuer ?? "-"} />
                <Field k="client_id" v={status.c1.clientId ?? "-"} />
                <Field k="redirect_uri" v={status.c1.redirectUri ?? "-"} />
                <Field k="scopes" v={status.c1.scopes ?? "-"} />
                <Field k="cookie" v={status.c1.cookieName ?? "-"} />
                <Field k="client secret" v={boolBadge(status.c1.clientSecretConfigured)} />
              </StatusDetails>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className={TITLE_ROW}>
                  <StatusBadge tone={status.c2.resolver === "platform" ? "success" : "warning"} dot>
                    {status.c2.resolver}
                  </StatusBadge>
                  C2 - entitlement
                </CardTitle>
              </CardHeader>
              <StatusDetails>
                <Field k="platform API" v={boolBadge(status.c2.platformApiConfigured)} />
                <Field k="product ticket" v={boolBadge(status.c2.productTicketConfigured)} />
                <Field k="console URL" v={status.c2.consoleUrl ?? "-"} />
                <Field k="cache TTL (ms)" v={status.c2.cacheTtlMs} />
              </StatusDetails>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>C3 - provisioning + usage</CardTitle>
              </CardHeader>
              <StatusDetails>
                <Field k="webhook secret" v={boolBadge(status.c3.webhookSecretConfigured)} />
                <Field k="webhook rotation (_NEXT)" v={boolBadge(status.c3.webhookRotationConfigured)} />
                <Field k="internal job token" v={boolBadge(status.c3.internalJobTokenConfigured)} />
              </StatusDetails>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className={TITLE_ROW}>
                  <StatusBadge tone={status.s2s.configured ? "success" : "warning"} dot>
                    {status.s2s.configured ? "ready" : "not configured"}
                  </StatusBadge>
                  S2S token minting
                </CardTitle>
              </CardHeader>
              <StatusDetails>
                <Field k="issuer" v={status.s2s.issuer ?? "-"} />
                <Field k="credential" v="the C1 OIDC client (no separate S2S secret)" />
              </StatusDetails>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className={TITLE_ROW}>
                  <StatusBadge tone={status.chat.resolver === "atlas" ? "success" : "warning"} dot>
                    {status.chat.resolver}
                  </StatusBadge>
                  Chat - Atlas
                </CardTitle>
              </CardHeader>
              <StatusDetails>
                <Field k="atlas API" v={boolBadge(status.chat.atlasApiConfigured)} />
              </StatusDetails>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className={TITLE_ROW}>
                  <StatusBadge tone={status.capability.runosApiConfigured ? "success" : "warning"} dot>
                    {status.capability.runosApiConfigured ? "configured" : "off"}
                  </StatusBadge>
                  Capability - Runos
                </CardTitle>
              </CardHeader>
              <StatusDetails>
                <Field k="runos API" v={boolBadge(status.capability.runosApiConfigured)} />
                <Field k="mode" v="on-behalf-of only (its guard requires a user subject)" />
              </StatusDetails>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Data plane</CardTitle>
              </CardHeader>
              <StatusDetails>
                <Field
                  k="database"
                  v={
                    <>
                      {boolBadge(status.data.database.reachable)}{" "}
                      {status.data.database.configured ? "configured" : "not configured"}
                    </>
                  }
                />
                {status.showInfra && status.data.database.host && (
                  <Field
                    k="db"
                    v={`${status.data.database.role}@${status.data.database.host}/${status.data.database.db}`}
                  />
                )}
                <Field
                  k="redis"
                  v={
                    <>
                      {boolBadge(status.data.redis.reachable)}{" "}
                      {status.data.redis.configured ? "configured" : "not configured"}
                    </>
                  }
                />
                {status.showInfra && status.data.redis.host && <Field k="host" v={status.data.redis.host} />}
              </StatusDetails>
            </Card>
          </Grid>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Live channel probes</CardTitle>
          </CardHeader>
          <StatusDetails>
            {probes.map((p) => (
              <Field key={p.endpoint} k={`${p.name} (${p.endpoint})`} v={p.status} />
            ))}
          </StatusDetails>
        </Card>
      </Stack>

      <nav className="flex flex-wrap gap-xs" aria-label="Related diagnostics">
        <ButtonLink href="/entitlement-matrix" variant="ghost" size="sm">Tier and status matrix</ButtonLink>
        <ButtonLink href="/chat/verification" variant="ghost" size="sm">Chat capability verification</ButtonLink>
        <ButtonLink href="/platform-check" variant="ghost" size="sm">Atlas/Runos platform check</ButtonLink>
      </nav>
    </Stack>
  );
}
