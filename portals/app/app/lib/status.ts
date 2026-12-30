import { BRAND } from "@vxtpl/shared/brand";
import { serviceIdentity } from "@vxture/shared";

type Env = Record<string, string | undefined>;

export function statusMode(env: Env): "off" | "public" | "authed" {
  const mode = (env.STATUS_PAGE ?? "public").toLowerCase();
  return mode === "off" || mode === "authed" ? mode : "public";
}

export function buildStatus(env: Env, time: string, dbReachable: boolean | null, redisReachable: boolean | null) {
  return {
    identity: {
      productCode: BRAND.productCode,
      gitSha: serviceIdentity({ service: BRAND.productCode + "-app", product: BRAND.productCode }).gitSha,
      appEnv: env.NEXT_PUBLIC_APP_ENV ?? env.NODE_ENV ?? "unknown",
      time,
    },
    data: { database: { reachable: dbReachable }, redis: { reachable: redisReachable } },
    chat: { atlasApiConfigured: Boolean(env.ATLAS_API_URL) },
    capability: { runosApiConfigured: Boolean(env.RUNOS_API_URL) },
  };
}
