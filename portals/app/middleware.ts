import { NextResponse, type NextRequest } from "next/server";

/**
 * Send an unverified visitor to the front door.
 *
 * This is a CHEAP check on purpose: presence of the RP session cookie, nothing
 * more. Middleware runs on the edge runtime, where the session store and JWKS
 * verification are not available - and even if they were, verifying on every
 * request would put a Redis read and a signature check in front of every
 * navigation. The real decision belongs to `/api/access`, which the gate calls.
 *
 * Before either, though, it tries to avoid the question entirely. See the
 * SILENT SSO block below: a visitor arriving from the platform is already
 * signed in at the IdP, and asking them to press a button to say so is asking
 * them to re-assert what accounts.vxture.com already knows.
 *
 * So the contract between the two layers is deliberately lopsided:
 *
 *   middleware  - "you have no cookie at all, so you certainly are not signed
 *                 in" -> gate. Cannot be fooled into letting someone in,
 *                 because a forged cookie only buys a trip to the gate, which
 *                 verifies properly.
 *   /api/access - the authority. Resolves the session, the account status, the
 *                 workspace and the entitlement, once.
 *
 * Nothing here is a security boundary. Every route that matters enforces its
 * own access (api/chat resolves the session; api/entitlement 401s; the DB layer
 * has its own least-privilege role). The middleware exists so a visitor arriving
 * at the domain meets a door instead of an empty product shell.
 */

/** Mirrors auth/lib/config.ts `defaultCookieName()`. */
function sessionCookieName(): string {
  const explicit = process.env.RP_SESSION_COOKIE_NAME;
  if (explicit) return explicit;
  if (process.env.VXTPL_IDENTITY_RUNTIME === "registered") {
    return /^https:/i.test(process.env.NEXT_PUBLIC_APP_URL ?? "") ? "__Host-vx_rp_session" : "vx_rp_session";
  }
  return process.env.NODE_ENV === "production" ? "__Host-vx_rp_session" : "vx_rp_session";
}

export function middleware(req: NextRequest): NextResponse {
  // The public product entry has no workspace data.
  if (req.nextUrl.pathname === "/") return NextResponse.next();
  // Sign-in not provisioned: never gate. On a developer machine this is the
  // normal state, and on a misconfigured deployment a gate would lock everyone
  // out of a product that is otherwise serving - `/api/access` reports the
  // misconfiguration instead, where an operator can see it.
  if (process.env.OIDC_RP_ENABLED !== "on") return NextResponse.next();

  if (req.cookies.has(sessionCookieName())) return NextResponse.next();

  const gate = new URL("/gate", req.url);
  // Where to come back to. `safeReturnTo` re-validates this on the login route,
  // so a crafted path cannot turn the round trip into an open redirect.
  const from = `${req.nextUrl.pathname}${req.nextUrl.search}`;
  gate.searchParams.set("from", from);
  return NextResponse.redirect(gate);
}

export const config = {
  /*
   * Product surfaces only. Everything excluded here either must stay reachable
   * for the gate to work at all, or is not a page:
   *   /gate            the door itself - gating it is an infinite redirect
   *   /auth/*          the login round trip, including the callback that SETS
   *                    the cookie this middleware looks for
   *   Operations pages and auth routes check the registered workforce host
   *   /api/*           routes enforce their own access and answer JSON; a 302
   *                    to an HTML page would surface as a JSON parse error
   *   /_next, favicon  build output and assets
   *   /logo.svg        public brand asset, must be fetchable by anyone
   *
   * **`public/` files served at the root are NOT excluded by `_next/*`.** Next
   * serves them from `/`, so middleware runs for them: an anonymous `GET
   * /logo.svg` matched this pattern and 302'd to the gate. Putting the file in
   * `public/` is necessary but not sufficient - the asset has to be named here
   * too, the same way `favicon.ico` already is. (2026-09-25: owner asked for
   * `https://vxtpl.vxture.com/logo.svg` to be reachable.)
   *
   * Named one by one on purpose, rather than a blanket "anything with a dot":
   * this matcher is the product's front door, and widening it by pattern is how
   * a real page ends up ungated by accident.
   */
  /*
   * `logo\.svg$` 的 `$` 不是装饰：否定前瞻里的分支是**前缀匹配**，不加锚点的
   * `logo\.svg` 会把 `/logo.svgx` 也排除掉——那等于给一个不存在的路径开了门。
   * 同样的宽松也存在于上面几个既有分支（`gate` 会顺带放行 `/gateway`，
   * `favicon.ico` 会放行 `/favicon.icox`）。那几条不在本次改动范围内，
   * 但记在这里：它们该收紧成精确匹配。
   */
  matcher: [
    "/((?!gate|auth|api|operations(?:$|/(?:integration(?:/verification|/sample)?|capabilities|content|permissions|config-general|config-capabilities|config-runtime|config-versions|runtime|audit)$|/auth/)|platform-check$|_next/static|_next/image|favicon.ico|favicon-operations\\.ico$|logo\\.svg$).*)",
  ],
};
