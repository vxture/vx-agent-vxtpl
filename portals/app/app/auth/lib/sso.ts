const SSO_ATTEMPT_BASE = "vx_sso_tried";

// Bound recovery when a newly issued product session cannot be read on return.
export const SSO_ATTEMPT_TTL_SECONDS = 30;

/**
 * The marker's name, host-prefixed exactly when the session cookie is - the
 * `__Host-` prefix requires Secure, which dev over http cannot satisfy.
 * `sessionCookieName` is passed in rather than derived so the two names can
 * never disagree about which environment they are in.
 */
export function ssoAttemptCookieName(sessionCookieName: string): string {
  return sessionCookieName.startsWith("__Host-") ? `__Host-${SSO_ATTEMPT_BASE}` : SSO_ATTEMPT_BASE;
}

export interface SsoMarkerOptions {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge: number;
}

export function ssoAttemptCookieOptions(sessionCookieName: string): SsoMarkerOptions {
  return {
    httpOnly: true,
    secure: sessionCookieName.startsWith("__Host-"),
    sameSite: "lax",
    path: "/",
    maxAge: SSO_ATTEMPT_TTL_SECONDS,
  };
}

/**
 * The authorize-error codes that mean "nobody is signed in here, and I was told
 * not to ask" (OIDC core 3.1.2.6). They are the EXPECTED answer to
 * `prompt=none`, not a failure: the visitor simply has no IdP session, and the
 * product should show its door. Every other error is a real one and still
 * rejects.
 */
const INTERACTION_REQUIRED = new Set([
  "login_required",
  "interaction_required",
  "consent_required",
  "account_selection_required",
]);

export function isInteractionRequired(error: string): boolean {
  return INTERACTION_REQUIRED.has(error);
}
