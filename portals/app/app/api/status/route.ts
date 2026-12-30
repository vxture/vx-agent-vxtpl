import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { buildStatus, statusMode } from "../../lib/status";
import { getOidcConfig } from "../../auth/lib/config";
import { getAuthUser } from "../../auth/lib/session";
import { customerIdentity } from "../../product-host/runtime";
import { probeDb, probeRedis } from "../../lib/dependency-probes";

// GET /api/status - monitoring summary. STATUS_PAGE controls visibility.
// Detailed acceptance evidence is read through workforce routes.
export const dynamic = "force-dynamic";

const noStore = { "cache-control": "no-store" };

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

  const [dbReachable, redisReachable] = await Promise.all([
    probeDb(process.env.DATABASE_URL),
    probeRedis(process.env.REDIS_URL),
  ]);
  return NextResponse.json(buildStatus(process.env, new Date().toISOString(), dbReachable, redisReachable), { headers: noStore });
}
