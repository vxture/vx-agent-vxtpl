import { BRAND } from "@vxtpl/shared/brand";
import type { OidcConfig } from "./config";
import { oidcClientAuthorization } from "./client-auth";

/** The legacy RP uses the same membership and authorization protocol as the registered host. */
export async function tenantScopeOidc(cfg: OidcConfig) {
  const { createOidcClient } = await import("@vxturestudio/app-framework-server");
  return createOidcClient({
    issuer: cfg.issuer, redirectUri: cfg.redirectUri, clientId: cfg.clientId,
    productCode: BRAND.productCode, plane: "customer",
  }, async () => oidcClientAuthorization(cfg));
}
