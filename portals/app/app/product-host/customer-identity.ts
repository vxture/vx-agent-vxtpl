import { createHash } from "node:crypto";
import type { ProductRegistrationSource } from "./registration";
import type { createProductPlaneHost } from "./plane-host";
import { profileFromClaims, toAuthUser, type AccessClaims, type AuthUser, type IdProfile } from "../auth/lib/claims";

export interface CustomerAuthContext {
  readonly user: AuthUser;
  readonly accessToken: string;
  readonly idToken: string;
  readonly profile: IdProfile;
  readonly scopeKey: string | null;
}
/** Trusted deployment switch, never a request parameter. Selected registration has no legacy fallback. */
export function createCustomerIdentity(input: {
  readonly source: ProductRegistrationSource;
  readonly host: ReturnType<typeof createProductPlaneHost>;
  readonly mode: () => string | undefined;
}) {
  function selected(): boolean {
    const value = input.mode();
    if (value === undefined || value === "legacy") return false;
    if (value !== "registered") throw Error("Invalid product identity mode");
    return true;
  }
  function registration() {
    const read = input.source.read("customer");
    if (read.status !== "ready") throw Error("Product identity registration unavailable");
    return read.registration;
  }
  return Object.freeze({ selected,
    cookieName(): string | null {
      if (!selected()) return null;
      const reg = registration();
      if (!input.host.ready("customer")) throw Error("Product identity runtime unavailable");
      return reg.cookieName;
    },
    async route(request: Request): Promise<Response | null> {
      try {
        if (!selected()) return null;
        registration();
        return await input.host.dispatch("customer", request) ?? Response.json({ status: "unavailable", reason: "identity-runtime" }, { status: 503, headers: { "cache-control": "no-store" } });
      } catch { return Response.json({ status: "unavailable", reason: "identity-runtime" }, { status: 503, headers: { "cache-control": "no-store" } }); }
    },
    /** undefined means legacy; null means no verified session. Throws on a selected but unavailable runtime. */
    async context(sessionId: string): Promise<CustomerAuthContext | null | undefined> {
      if (!selected()) return undefined;
      const reg = registration();
      const request = new Request(new URL("/auth/session", reg.appOrigin), { headers: { cookie: /^[A-Za-z0-9_-]{43}$/.test(sessionId) ? `${reg.cookieName}=${sessionId}` : "" } });
      const result = await input.host.serverContext("customer", request);
      if (!result) return null;
      if (!selected() || !input.source.current(reg) || result.id !== sessionId || result.claims.sub !== result.session.subject || /^opr_/i.test(result.session.subject)) throw Error("Product identity context changed");
      // Display/draft namespace only. Claims and tokens were verified by the shared App.
      const workspace = result.claims.active_workspace;
      const organization = typeof result.claims.active_org === "string" ? result.claims.active_org : null;
      const scopeKey = typeof workspace === "string" && workspace
        ? createHash("sha256").update(JSON.stringify(["registered-workspace:v1", reg.namespace, result.session.subject, organization, workspace])).digest("base64url")
        : null;
      const user = toAuthUser(result.claims as unknown as AccessClaims);
      return Object.freeze({ user, accessToken: result.session.accessToken, idToken: result.session.idToken, profile: profileFromClaims(result.claims), scopeKey });
    },
  });
}
