import { createHash, createHmac } from "node:crypto";
import { BRAND } from "@vxtpl/shared/brand";
import type { CustomerAccessHost } from "@vxturestudio/app-framework-server/platform";
import { assertInternalTarget } from "../lib/internal-target";
import { mintS2S, PLATFORM_AUDIENCE } from "../lib/s2s-token";
import type { ProductRegistration, ProductRegistrationSource } from "./registration";

const digest = (values: readonly unknown[]) => createHash("sha256").update(JSON.stringify(values)).digest("hex");

export function customerEntitlementPartition(registration: ProductRegistration, workspace: string) {
  return digest([registration.namespace, workspace]);
}

export function createRegisteredCustomerPlatform(source: ProductRegistrationSource): CustomerAccessHost {
  return {
    async binding(session, scope) {
      const read = source.read("customer");
      if (read.status !== "ready" || session.subject !== scope.subject) throw new Error("Customer platform binding unavailable");
      const { registration } = read;
      const origin = () => {
        const target = assertInternalTarget(process.env.PLATFORM_API_URL ?? "");
        if (target.username || target.password || target.search || target.hash || target.pathname !== "/") {
          throw new Error("Invalid registered platform origin");
        }
        return target.origin;
      };
      const endpoint = origin();
      function assertCurrent() {
        if (!source.current(registration) || origin() !== endpoint) throw new Error("Customer platform binding changed");
      }
      const context = Object.freeze({ plane: "customer" as const, partition: registration.namespace,
        scopeKey: createHmac("sha256", registration.namespace)
          .update(JSON.stringify([scope.organizationId, scope.workspaceId, scope.subject])).digest("hex"),
        generation: registration.generation,
        bindingRevision: String(registration.generation) });
      return {
        host: {
          async current() { assertCurrent(); return context; },
          async origin() { assertCurrent(); return endpoint; },
          async authorize(operation, _context, request) {
            assertCurrent();
            const { claims, token } = await mintS2S(PLATFORM_AUDIENCE, { subjectToken: session.accessToken });
            if (claims.aud !== PLATFORM_AUDIENCE || claims.act?.sub !== BRAND.productCode || claims.mode !== "obo" ||
                claims.scope !== "tool:vxture" || claims.sub !== scope.subject || claims.org_id !== scope.organizationId ||
                claims.workspace_id !== scope.workspaceId) throw new Error("Platform ticket scope changed");
            assertCurrent();
            const headers = new Headers(request.headers);
            headers.set("authorization", "Bearer " + token);
            const target = new URL(request.url);
            if (operation === "commercial.entitlements") {
              target.searchParams.set("workspace_id", scope.workspaceId);
              target.searchParams.set("product", BRAND.productCode);
            }
            return new Request(target, new Request(request, { headers }));
          },
        },
        entitlements: {
          async matches(workspace, product) { assertCurrent(); return workspace === scope.workspaceId && product === BRAND.productCode; },
          async cachePartition() { assertCurrent(); return customerEntitlementPartition(registration, scope.workspaceId); },
        },
        async matches(value) {
          assertCurrent();
          return value.subject === scope.subject && value.organizationId === scope.organizationId && value.workspaceId === scope.workspaceId;
        },
      };
    },
  };
}
