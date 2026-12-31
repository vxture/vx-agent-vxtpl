import { createHash } from "node:crypto";
import type { ProductPlane, ProductRegistration, ProductRegistrationSource } from "./registration";

/** Narrow product adapter; shared Framework runtime owns tokens, association and permissions. */
export type IntegrationPermission = "integration.read" | "integration.execute";
export type ConfigurationPermission = "configuration.read" | "configuration.manage";

export interface ConfigurationAccess {
  readonly subject: string;
  readonly sessionId: string;
  readonly stamp: string;
}

export interface ProductPlaneRuntime {
  owns(request: Request): boolean;
  handleMounted(request: Request): Promise<Response>;
  dispose(): void;
  serverContext?(request: Request): Promise<ProductServerContext | null>;
  integrationAccess?(request: Request, permission: IntegrationPermission): Promise<{ readonly sessionId: string; readonly revision: string } | null>;
  configurationAccess?(request: Request, permission: ConfigurationPermission, resource: string): Promise<ConfigurationAccess | null>;
  readWorkforceDirectory?(request: Request): Promise<WorkforceDirectory>;
}
export type WorkforceDirectory =
  | { readonly state: "ready"; readonly members: readonly { readonly subject: string; readonly displayName: string | null; readonly role: "owner" | "member"; readonly effective: boolean }[] }
  | { readonly state: "denied" | "unavailable" };
/** Server-only projection of the verified shared App context. Never a browser DTO. */
export interface ProductServerContext {
  readonly id: string;
  readonly session: { readonly subject: string; readonly accessToken: string; readonly idToken: string; readonly sid?: string | null };
  readonly claims: Readonly<Record<string, unknown>>;
}
const unavailable = (plane: ProductPlane, reason: string) => Response.json({ schemaVersion: 1, plane, status: "unavailable", reason }, { status: 503, headers: { "cache-control": "no-store" } });

export function createProductPlaneHost(source: ProductRegistrationSource) {
  const mounted = new Map<ProductPlane, { registration: ProductRegistration; runtime: ProductPlaneRuntime }>();
  return Object.freeze({
    ready(plane: ProductPlane): boolean {
      const entry = mounted.get(plane);
      return !!entry && source.current(entry.registration);
    },
    /** Called only by trusted server bootstrap after constructing a registered FW App. */
    mount(registration: ProductRegistration, runtime: ProductPlaneRuntime) {
      if (!source.current(registration) || typeof runtime.owns !== "function" || typeof runtime.handleMounted !== "function" || typeof runtime.dispose !== "function" || mounted.has(registration.plane)) throw Error("Invalid product runtime mount");
      if ([...mounted.values()].some(value => value.runtime === runtime)) throw Error("Separate plane runtimes required");
      const entry = { registration, runtime }; mounted.set(registration.plane, entry);
      return () => { if (mounted.get(registration.plane) === entry) { mounted.delete(registration.plane); runtime.dispose(); } };
    },
    async dispatch(plane: ProductPlane, request: Request): Promise<Response | null> {
      const entry = mounted.get(plane);
      if (!entry) return plane === "customer" ? null : unavailable(plane, source.read(plane).status === "ready" ? "runtime-not-mounted" : "registration-unavailable");
      if (!source.current(entry.registration)) { mounted.delete(plane); entry.runtime.dispose(); return unavailable(plane, "registration-changed"); }
      try {
        if (!entry.runtime.owns(request)) return new Response(null, { status: 404, headers: { "cache-control": "no-store" } });
        const response = await entry.runtime.handleMounted(request);
        if (!source.current(entry.registration) || mounted.get(plane) !== entry) { await response.body?.cancel().catch(() => {}); return unavailable(plane, "registration-changed"); }
        return response;
      } catch { return unavailable(plane, "runtime-unavailable"); }
    },
    async serverContext(plane: ProductPlane, request: Request): Promise<ProductServerContext | null> {
      const entry = mounted.get(plane);
      if (!entry || !source.current(entry.registration) || !entry.runtime.serverContext || !entry.runtime.owns(request)) throw Error("Product identity runtime unavailable");
      const context = await entry.runtime.serverContext(request);
      if (!source.current(entry.registration) || mounted.get(plane) !== entry) throw Error("Product identity registration changed");
      return context;
    },
    async workforceIntegrationScope(request: Request, registration: ProductRegistration, permission: IntegrationPermission = "integration.read") {
      const entry = mounted.get("workforce");
      if (!entry?.runtime.integrationAccess || entry.registration.namespace !== registration.namespace ||
          !source.current(entry.registration) || !entry.runtime.owns(request)) {
        throw Error("Workforce integration runtime unavailable");
      }
      const access = await entry.runtime.integrationAccess(request, permission);
      if (!source.current(entry.registration) || mounted.get("workforce") !== entry) {
        throw Error("Workforce registration changed");
      }
      return access && {
        scopeKey: createHash("sha256").update(JSON.stringify([registration.namespace, access.sessionId, access.revision])).digest("hex"),
        generation: registration.generation,
      };
    },
    async workforceConfigurationAccess(request: Request, permission: ConfigurationPermission, resource: string) {
      const entry = mounted.get("workforce");
      if (!entry?.runtime.configurationAccess || !source.current(entry.registration) || !entry.runtime.owns(request)) {
        throw Error("Workforce configuration runtime unavailable");
      }
      const access = await entry.runtime.configurationAccess(request, permission, resource);
      if (!source.current(entry.registration) || mounted.get("workforce") !== entry) throw Error("Workforce registration changed");
      return access;
    },
    async readWorkforceDirectory(request: Request): Promise<WorkforceDirectory> {
      const entry = mounted.get("workforce");
      if (!entry?.runtime.readWorkforceDirectory || !source.current(entry.registration) || !entry.runtime.owns(request)) {
        return { state: "unavailable" };
      }
      const result = await entry.runtime.readWorkforceDirectory(request);
      return source.current(entry.registration) && mounted.get("workforce") === entry ? result : { state: "unavailable" };
    },
  });
}
