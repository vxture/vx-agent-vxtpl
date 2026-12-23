import type { GateFailure } from "./destination";

/** Keep browser callback failures in the product gate. The runtime owns the handshake. */
export async function registeredCallbackResponse(
  response: Response,
  destination: (failure: GateFailure) => string,
): Promise<Response> {
  if (response.status !== 400 && response.status !== 503) return response;

  const body: unknown = await response.clone().json().catch(() => null);
  if (!body || typeof body !== "object" || !("error" in body)) return response;

  let failure: GateFailure;
  if (response.status === 503) {
    if (body.error !== "authentication_failed" && body.error !== "unavailable") return response;
    failure = "unavailable";
  } else {
    if (!["cancelled", "invalid_callback", "authentication_failed", "session_revoked"].some(code => code === body.error)) {
      return response;
    }
    failure = body.error === "cancelled" ? "cancelled" : "callback";
  }

  const headers = new Headers({ location: destination(failure), "cache-control": "no-store", "referrer-policy": "no-referrer" });
  for (const cookie of response.headers.getSetCookie()) headers.append("set-cookie", cookie);
  return new Response(null, { status: 303, headers });
}
