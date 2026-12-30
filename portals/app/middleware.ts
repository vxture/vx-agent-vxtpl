import { NextResponse, type NextRequest } from "next/server";
import { productGateHref, productRoutes } from "./app/framework/product-experience";

/** Route requests by cookie presence. Server pages and APIs verify access. */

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
  // The deployed preview layout returns 404 before any sign-in flow.
  if ((process.env.DEPLOY_STAGE === "production" || process.env.DEPLOY_STAGE === "beta") &&
    (req.nextUrl.pathname === productRoutes.frameworks || req.nextUrl.pathname.startsWith(productRoutes.frameworks + "/"))) {
    return NextResponse.next();
  }
  // Let the server distinguish local samples from unconfigured deployments.
  if (process.env.OIDC_RP_ENABLED !== "on") return NextResponse.next();

  if (req.cookies.has(sessionCookieName())) return NextResponse.next();

  // Where to come back to. `safeReturnTo` re-validates this on the login route,
  // so a crafted path cannot turn the round trip into an open redirect.
  const from = `${req.nextUrl.pathname}${req.nextUrl.search}`;
  return NextResponse.redirect(new URL(productGateHref(from), req.url));
}

export const config = {
  // Exclude the gate, auth routes, API handlers and named public assets.
  // Anchor named public assets at the end of the path.
  matcher: [
    "/((?!gate|auth|api|operations(?:$|/(?:integration(?:/verification|/sample)?|help|capabilities|content|permissions|config-general|config-capabilities|config-runtime|config-versions|runtime|audit)$|/auth/)|platform-check$|_next/static|_next/image|favicon.ico|favicon-operations\\.ico$|logo\\.svg$).*)",
  ],
};
