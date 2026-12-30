import { NextResponse, type NextRequest } from "next/server";
import { productGateHref, productRoutes } from "./app/framework/product-experience";
import { SILENT_LOGIN_DESTINATION_HEADER } from "./app/access/destination";
import { customerSessionCookieName } from "./app/auth/lib/session-cookie-name";
import { ssoAttemptCookieName } from "./app/auth/lib/sso";

/** Route requests by cookie presence. Server pages and APIs verify access. */

export function middleware(req: NextRequest): NextResponse {
  // The public product entry has no workspace data.
  if (req.nextUrl.pathname === "/") return NextResponse.next();
  // The deployed preview layout returns 404 before any sign-in flow.
  if ((process.env.DEPLOY_STAGE === "production" || process.env.DEPLOY_STAGE === "beta") &&
    (req.nextUrl.pathname === productRoutes.frameworks || req.nextUrl.pathname.startsWith(productRoutes.frameworks + "/"))) {
    return NextResponse.next();
  }
  // Let the server distinguish local samples from unconfigured deployments.
  if (process.env.OIDC_RP_ENABLED !== "on") return NextResponse.next();

  const registered = process.env.VXTPL_IDENTITY_RUNTIME === "registered";
  const sessionCookie = customerSessionCookieName(process.env, registered);
  if (req.cookies.has(sessionCookie)) return NextResponse.next();

  // Where to come back to. `safeReturnTo` re-validates this on the login route,
  // so a crafted path cannot turn the round trip into an open redirect.
  const from = `${req.nextUrl.pathname}${req.nextUrl.search}`;
  const runtime = process.env.VXTPL_IDENTITY_RUNTIME;
  // Dispatch a document navigation to the same login handler without two
  // browser round trips. RSC requests and other identity modes use the gate.
  if ((!runtime || runtime === "legacy") && req.method === "GET" &&
      req.headers.get("sec-fetch-mode") === "navigate" &&
      !req.cookies.has(ssoAttemptCookieName(sessionCookie)) &&
      process.env.OIDC_CLIENT_SECRET && process.env.OIDC_REDIRECT_URI) {
    // Keep the original query intact across Next's rewrite URL decoding.
    const headers = new Headers(req.headers);
    headers.set(SILENT_LOGIN_DESTINATION_HEADER, from);
    return NextResponse.rewrite(new URL("/auth/login?silent=1", req.url), { request: { headers } });
  }
  return NextResponse.redirect(new URL(productGateHref(from), req.url));
}

export const config = {
  // Exclude the gate, auth routes, API handlers and named public assets.
  // Anchor named public assets at the end of the path.
  matcher: [
    "/((?!gate|auth|api|operations(?:$|/(?:integration(?:/verification|/sample)?|help|capabilities|content|permissions|config-general|config-capabilities|config-runtime|config-versions|runtime|audit)$|/auth/)|platform-check$|_next/static|_next/image|favicon.ico|favicon-operations\\.ico$|logo\\.svg$).*)",
  ],
};
