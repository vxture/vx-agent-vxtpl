import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { buildStatus, statusMode } from "../../lib/status";
import { getOidcConfig } from "../../auth/lib/config";
import { getAuthUser } from "../../auth/lib/session";
import { customerIdentity } from "../../product-host/runtime";

// GET /api/status - monitoring summary. STATUS_PAGE controls visibility.
// Detailed acceptance evidence is read through workforce routes.
export const dynamic = "force-dynamic";

const PROBE_TIMEOUT_MS = 1000;
const noStore = { "cache-control": "no-store" };

function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([p, new Promise<T>((r) => setTimeout(() => r(fallback), ms))]);
}

async function probeDb(url?: string): Promise<boolean | null> {
  if (!url) return null;
  return withTimeout(
    (async () => {
      const { Client } = await import("pg");
      const c = new Client({ connectionString: url, connectionTimeoutMillis: PROBE_TIMEOUT_MS });
      try {
        await c.connect();
        await c.query("SELECT 1");
        return true;
      } catch {
        return false;
      } finally {
        try {
          await c.end();
        } catch {
          /* ignore */
        }
      }
    })(),
    PROBE_TIMEOUT_MS + 200,
    false,
  );
}

async function probeRedis(url?: string): Promise<boolean | null> {
  if (!url) return null;
  return withTimeout(
    (async () => {
      const { default: Redis } = await import("ioredis");
      const r = new Redis(url, { connectTimeout: PROBE_TIMEOUT_MS, maxRetriesPerRequest: 1, lazyConnect: true });
      try {
        await r.connect();
        await r.ping();
        return true;
      } catch {
        return false;
      } finally {
        r.disconnect();
      }
    })(),
    PROBE_TIMEOUT_MS + 200,
    false,
  );
}

export async function GET(): Promise<Response> {
  const mode = statusMode(process.env);
  if (mode === "off") return new NextResponse("not found", { status: 404, headers: noStore });

  if (mode === "authed") {
    const cfg = getOidcConfig();
    let cookieName: string;
    try {
      cookieName = customerIdentity.cookieName() ?? cfg.cookieName;
    } catch {
      return new NextResponse("unavailable", { status: 503, headers: noStore });
    }
    const jar = await cookies();
    const rpsid = jar.get(cookieName)?.value;
    const user = rpsid ? await getAuthUser(cfg, rpsid).catch(() => undefined) : null;
    if (user === undefined) return new NextResponse("unavailable", { status: 503, headers: noStore });
    if (!user || (user.accountStatus && user.accountStatus !== "active")) {
      return new NextResponse("unauthorized", { status: 401, headers: noStore });
    }
  }

  const status = buildStatus(process.env, new Date().toISOString());
  const [dbReachable, redisReachable] = await Promise.all([
    probeDb(process.env.DATABASE_URL),
    probeRedis(process.env.REDIS_URL),
  ]);
  return NextResponse.json({
    identity: status.identity,
    data: {
      database: { reachable: dbReachable },
      redis: { reachable: redisReachable },
    },
    chat: { atlasApiConfigured: status.chat.atlasApiConfigured },
    capability: { runosApiConfigured: status.capability.runosApiConfigured },
  }, { headers: noStore });
}
