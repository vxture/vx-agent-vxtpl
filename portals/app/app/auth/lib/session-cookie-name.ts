const CUSTOMER_COOKIE = "vx_rp_session";

export function customerSessionCookieName(environment: Record<string, string | undefined>, registered = false): string {
  const secure = registered
    ? /^https:/i.test(environment.NEXT_PUBLIC_APP_URL ?? "")
    : environment.NODE_ENV === "production";
  const configured = environment.RP_SESSION_COOKIE_NAME;
  return (registered ? configured : configured || undefined) ?? (secure ? "__Host-" + CUSTOMER_COOKIE : CUSTOMER_COOKIE);
}
