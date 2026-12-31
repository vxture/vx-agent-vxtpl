import { createRegisteredPlaneApp, WorkforceError, type RegisteredPlaneOptions } from "@vxturestudio/app-framework-server";
import { isProductPlanePath } from "@vxturestudio/app-framework/contracts";
import type { ProductPlane, ProductRegistrationSource } from "./registration";
import type { createProductPlaneHost } from "./plane-host";
import { createProductOperationsPolicy } from "./operations-policy";

export type RegisteredProductPorts = Pick<RegisteredPlaneOptions, "redis" | "presentation" | "customerAccess">;
/** Preferred composition. Install only after approved packages exist; never copy protocol code. */
export function mountRegisteredProductPlanes(input: {
  readonly source: ProductRegistrationSource;
  readonly host: ReturnType<typeof createProductPlaneHost>;
  readonly customer?: RegisteredProductPorts;
  readonly workforce?: Omit<RegisteredProductPorts, "presentation" | "customerAccess"> & {
    readonly presentation: Omit<RegisteredPlaneOptions["presentation"], "policy" | "customer">;
    readonly permissions: Parameters<typeof createProductOperationsPolicy>[0]["permissions"];
    readonly audit: Parameters<typeof createProductOperationsPolicy>[0]["audit"];
  };
}) {
  const releases: (() => void)[] = [];
  const apps: Partial<Record<ProductPlane, ReturnType<typeof createRegisteredPlaneApp>>> = {};
  try {
    for (const plane of ["customer", "workforce"] as const) {
      const ports = input[plane]; if (!ports) continue;
      const read = input.source.read(plane);
      if (read.status !== "ready") throw Error("Product registration is unavailable");
      const reg = read.registration, current = async (namespace: string) => namespace === reg.namespace && input.source.current(reg);
      const authorization = () => input.source.authorization(reg);
      const workforce = plane === "workforce" ? input.workforce : undefined;
      const app = createRegisteredPlaneApp({ redis: ports.redis, namespace: reg.namespace,
        ...(workforce ? { presentation: { ...workforce.presentation, policy: createProductOperationsPolicy({ source: input.source, registration: reg, permissions: workforce.permissions, audit: workforce.audit }) } } : { presentation: input.customer!.presentation, customerAccess: input.customer!.customerAccess }),
        app: { plane, environment: reg.environment, appOrigin: reg.appOrigin, cookieName: reg.cookieName, sessionTtlSeconds: reg.sessionTtlSeconds },
        oidc: { current, async binding() {
          if (!await current(reg.namespace)) throw Error("Product registration changed");
          return { namespace: reg.namespace, registration: { issuer: reg.issuer, clientId: reg.clientId, productCode: reg.productCode, redirectUri: reg.redirectUri, plane, requestWorkforcePhone: reg.requestWorkforcePhone }, postLogoutRedirectUri: reg.postLogoutRedirectUri, authorization };
        } },
        ...(plane === "workforce" ? { workforce: { current, async binding() {
          if (!await current(reg.namespace)) throw Error("Product registration changed");
          return { namespace: reg.namespace, issuer: reg.issuer, clientId: reg.clientId, productId: reg.productId!, authorization };
        } } } : {}),
        matchesProduct: product => product === reg.productCode,
      });
      try {
        releases.push(input.host.mount(reg, {
          owns: request => isProductPlanePath(plane, new URL(request.url).pathname),
          handleMounted: request => app.handleMounted(request), dispose: () => app.dispose(),
          serverContext: request => app.serverContext(request),
          ...(workforce && {
            async integrationAccess(request: Request, permission) {
              const context = await app.requirePermission(request, permission);
              return context && { sessionId: context.id, revision: context.association.revision };
            },
            async configurationAccess(request: Request, permission, resource) {
              try {
                const context = await app.requirePermission(request, permission, resource);
                if (!context) return null;
                const { association } = context;
                const fact = await workforce.permissions(association, permission, resource).current();
                if (fact.platformEligibility !== "allowed" || !fact.actions?.includes(permission)) return null;
                return { subject: association.subject, sessionId: context.id,
                  stamp: JSON.stringify([association.revision, fact.roleRevision]) };
              } catch (error) {
                if (error instanceof WorkforceError && error.code === "denied") return null;
                throw error;
              }
            },
            async readWorkforceDirectory(request: Request) {
              try {
                const directory = await app.members(request);
                return { state: "ready" as const, members: directory.items };
              } catch (error) {
                return { state: error instanceof WorkforceError && error.code === "denied" ? "denied" as const : "unavailable" as const };
              }
            },
          }),
        }));
      } catch (error) { app.dispose(); throw error; }
      apps[plane] = app;
    }
    return Object.freeze({ ...apps, dispose() { for (const release of releases.reverse()) release(); } });
  } catch (error) { for (const release of releases.reverse()) release(); throw error; }
}
