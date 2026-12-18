import { BRAND } from "@vxtpl/shared/brand";
import { customerResourceReport, workforceResourceReport } from "@vxturestudio/app-framework-server";
import { createRecoveringStartup } from "./bootstrap";
import { createProductIdentityBootstrap } from "./registered-bootstrap";
import { createRegisteredCustomerPlatform } from "./customer-platform";
import { identityRedisStatus, openIdentityRedis } from "./identity-redis";
import { productPlanes, productRegistrations } from "./runtime";
import { createWorkforcePermissions } from "./workforce-permissions";

async function startIdentity(): Promise<"ready" | "unconfigured" | "unavailable"> {
  const mode = process.env.VXTPL_IDENTITY_RUNTIME || "legacy";
  if (mode !== "legacy" && mode !== "registered") return "unconfigured";
  const workforceEnabled = process.env.WORKFORCE_OIDC_RP_ENABLED === "on";
  const workforce = workforceEnabled ? productRegistrations.read("workforce") : undefined;
  if (workforce && workforce.status !== "ready") return "unconfigured";
  if (mode === "legacy" && !workforce) return "ready";
  if ((mode === "registered" && productRegistrations.read("customer").status !== "ready") ||
      identityRedisStatus(process.env.REDIS_URL) !== "configured") return "unconfigured";

  const workforceRegistration = workforce?.registration;
  const bootstrap = createProductIdentityBootstrap({
    source: productRegistrations,
    host: productPlanes,
    customerMode: mode,
    customer: mode === "registered" ? {
      customerAccess: createRegisteredCustomerPlatform(productRegistrations),
      presentation: { customer: {
        resources: (commercial, workspace, scope) => customerResourceReport(commercial, workspace, BRAND.productCode, scope, []),
      } },
    } : undefined,
    workforce: workforceRegistration ? {
      ...createWorkforcePermissions(workforceRegistration),
      presentation: {
        workforceResources: (raw, scope) => workforceResourceReport(raw, workforceRegistration.productId!, workforceRegistration.environment, scope, []),
        // The published App RC requires a history projector. Product history is not enabled in VT02.
        workforceHistory: () => { throw new Error("Workforce history is unavailable"); },
      },
    } : undefined,
    openRedis: () => openIdentityRedis(process.env.REDIS_URL),
  });
  return await bootstrap.start() ? "ready" : "unavailable";
}

const startupKey = Symbol.for("vxture.product." + BRAND.productCode + ".identity-startup.v1");
const processStartup = globalThis as typeof globalThis & { [startupKey: symbol]: (() => Promise<boolean>) | undefined };

export function startProductIdentity(): Promise<boolean> {
  return (processStartup[startupKey] ??= createRecoveringStartup(startIdentity))();
}
