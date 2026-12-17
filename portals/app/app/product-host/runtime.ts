import { BRAND } from "@vxtpl/shared/brand";
import { createProductRegistrationSource } from "./registration";
import { createProductPlaneHost } from "./plane-host";
import { createCustomerIdentity } from "./customer-identity";

function createRuntime() {
  const registrations = createProductRegistrationSource(BRAND.productCode, () => process.env);
  const planes = createProductPlaneHost(registrations);
  return Object.freeze({ registrations, planes, customer: createCustomerIdentity({ source: registrations, host: planes, mode: () => process.env.VXTPL_IDENTITY_RUNTIME }) });
}
/** Next instrumentation and separately bundled routes must share one server-process host.
 * Product-owned key; no cross-product credentials. Environment is reread on every guard.
 */
const key = Symbol.for(`vxture.product.${BRAND.productCode}.identity-host.v1`);
const processHost = globalThis as typeof globalThis & { [key: symbol]: ReturnType<typeof createRuntime> | undefined };
const runtime = processHost[key] ??= createRuntime();
export const productRegistrations = runtime.registrations;
export const productPlanes = runtime.planes;
export const customerIdentity = runtime.customer;

/** Entry point for Next routes owned by the workforce plane. */
export async function handleWorkforceRoute(request: Request): Promise<Response> {
  return await productPlanes.dispatch("workforce", request) ??
    new Response(null, { status: 503, headers: { "cache-control": "no-store" } });
}
