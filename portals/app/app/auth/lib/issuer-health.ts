/** Read the trusted issuer's public metadata without following upstream redirects. */
export async function issuerMetadataMatches(issuer: string, jwksUrl: string): Promise<boolean> {
  const request = { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000) } as const;
  const [discovery, jwks] = await Promise.all([
    fetch(`${issuer}/.well-known/openid-configuration`, request),
    fetch(jwksUrl, request),
  ]);
  if (!discovery.ok || !jwks.ok) return false;
  const [doc, keys] = await Promise.all([discovery.json(), jwks.json()]);
  return doc?.issuer === issuer && doc?.jwks_uri === jwksUrl &&
    Array.isArray(keys?.keys) && keys.keys.some((key: { kty?: string }) => key?.kty === "RSA");
}
