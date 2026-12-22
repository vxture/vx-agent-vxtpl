"use client";

import { useEffect, useState } from "react";
import { Banner, Button, ButtonLink, Card, CardContent, CardHeader, CardTitle, DetailList, DetailRow, Grid, Stack, StatusBadge, ViewHeader } from "../../ds";
import type { IntegrationStatus } from "../../lib/status";
import "../../styles/verification.css";

// Integration-status dashboard (product_240 verification surface): at-a-glance
// view of all platform-integration config + live channel probes. Data comes from
// /api/status (non-secret only); channel probes are client-side. Gating (off/
// authed/public) is enforced by /api/status.

const CHANNELS = [
  { name: "health", endpoint: "/api/health" },
  { name: "C1 auth (session)", endpoint: "/auth/session" },
  { name: "C2 entitlement", endpoint: "/api/entitlement" },
] as const;
type Channel = (typeof CHANNELS)[number];

async function readChannel(channel: Channel, signal: AbortSignal): Promise<string> {
  const response = await fetch(channel.endpoint, { cache: "no-store", signal });
  if (response.status === 401) return "Sign-in required";
  if (response.status === 403) return "Access denied";
  if (!response.ok) return `Unavailable (HTTP ${response.status})`;
  if (channel.endpoint === "/auth/session") {
    const body = await response.json();
    return body.authenticated === true ? "Signed in" : "No active session";
  }
  if (channel.endpoint === "/api/entitlement") {
    const body = await response.json();
    if (typeof body.gates?.productAccess !== "boolean") return "Entitlement response unavailable";
    return body.gates.productAccess ? "Product access granted"
      : body.gates.seatRequired ? "Workspace assignment required"
      : body.gates.dataAccess ? "Data access only" : "No product access";
  }
  return "Reachable";
}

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

function Reachability({ configured, reachable }: { configured: boolean; reachable?: boolean | null }) {
  const tone = reachable === true ? "success" : reachable === false ? "danger" : "neutral";
  const label = reachable === true ? "Reachable" : reachable === false ? "Unreachable" : configured ? "Not checked" : "Not configured";
  return <StatusBadge tone={tone} dot>{label}</StatusBadge>;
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
  const [probes, setProbes] = useState<string[]>([]);
  const [busy, setBusy] = useState(true);
  const [revision, retry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]);
    setStatus(null);
    setGate(null);
    setProbes([]);
    setBusy(true);
    async function read() {
      try {
        const response = await fetch("/api/status", { cache: "no-store", signal });
        if (controller.signal.aborted) return;
        if (response.status === 404) return setGate("The status page is disabled.");
        if (response.status === 401) return setGate("Sign in to view the status page.");
        if (!response.ok) throw Error("Status unavailable");
        const snapshot: IntegrationStatus = await response.json();
        if (!snapshot?.identity || !snapshot.data) throw Error("Status unavailable");
        signal.throwIfAborted();
        setStatus(snapshot);
        const results = await Promise.all(CHANNELS.map(channel => readChannel(channel, signal).catch(() => "Unreachable")));
        if (!controller.signal.aborted) setProbes(results);
      } catch {
        if (!controller.signal.aborted) setGate("The status service is temporarily unavailable.");
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    void read();
    return () => controller.abort();
  }, [revision]);

  return (
    <Stack gap="md">
      <ViewHeader
        title="Integration status"
        description={<span className="verification-description">Non-secret config presence + live channel probes across every platform-integration surface.</span>}
        action={<Button variant="outline" onClick={() => retry(value => value + 1)} disabled={busy}>{busy ? "Reading status…" : "Refresh status"}</Button>}
      />
      <Stack gap="md">
        {gate && <Banner tone="warning" title={gate} />}

        {status?.integrationConfigIncomplete && (
          <Banner
            tone="danger"
            title="Integration configuration incomplete"
            description={
              <span className="verification-description">
                Check the product OIDC client, platform API and Atlas URL before running live probes.
              </span>
            }
          />
        )}

        {status && (
          <Grid gap="md" className="verification-status-grid">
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
                      <Reachability {...status.data.database} />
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
                      <Reachability {...status.data.redis} />
                    </>
                  }
                />
                {status.showInfra && status.data.redis.host && <Field k="host" v={status.data.redis.host} />}
              </StatusDetails>
            </Card>
          </Grid>
        )}

        {status && <Card>
          <CardHeader>
            <CardTitle>Live channel probes</CardTitle>
          </CardHeader>
          <StatusDetails>
            {CHANNELS.map((channel, index) => (
              <Field key={channel.endpoint} k={`${channel.name} (${channel.endpoint})`} v={probes[index] ?? "Reading…"} />
            ))}
          </StatusDetails>
        </Card>}
      </Stack>

      <nav className="flex flex-wrap gap-xs" aria-label="Related diagnostics">
        <ButtonLink href="/entitlement-matrix" variant="ghost" size="sm">Tier and status matrix</ButtonLink>
        <ButtonLink href="/chat/verification" variant="ghost" size="sm">Chat capability verification</ButtonLink>
        <ButtonLink href="/platform-check" variant="ghost" size="sm">Atlas/Runos platform check</ButtonLink>
      </nav>
    </Stack>
  );
}
