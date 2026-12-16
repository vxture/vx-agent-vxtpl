import { getPrismaClient } from "../lib/db";
import { VXTPL_OPERATIONS_ACTIONS } from "./operations-directory";
import type { ProductRegistration } from "./registration";

type Association = {
  readonly productId: string;
  readonly subject: string;
  readonly authorized: boolean;
  readonly ownerMissing: boolean;
  readonly revision: string;
};
type Resource = { readonly type: string; readonly key: string };
type WorkforceDecision = {
  readonly plane: "workforce";
  readonly productId: string;
  readonly subject: string;
  readonly action: string;
  readonly resource: string | null;
  readonly result: "allowed" | "denied";
  readonly revision: string;
};

/** Supplies persisted local action grants and audit evidence to the FW policy. */
export function createWorkforcePermissions(registration: ProductRegistration) {
  if (registration.plane !== "workforce" || !registration.productId) {
    throw new Error("Independent workforce registration required");
  }
  const binding = Object.freeze({
    productId: registration.productId,
    deploymentId: registration.deploymentId,
    environment: registration.environment,
  });
  const context = Object.freeze({
    plane: "workforce" as const,
    partition: registration.namespace,
    scopeKey: binding.productId,
    generation: registration.generation,
    bindingRevision: String(registration.generation),
  });
  const assertProduct = (productId: string) => {
    if (productId !== binding.productId) throw new Error("Workforce product scope changed");
  };
  async function append(event: {
    sub: string;
    action: string;
    resourceKey: string | null;
    stage: "local" | "workforce";
    result: "allowed" | "denied" | "unavailable";
    platformRevision: string;
    permissionStamp?: string;
  }) {
    const db = await getPrismaClient();
    // Use an insert without RETURNING so the application needs no audit read grant.
    await db.workforcePermissionAudit.createMany({ data: { ...binding, ...event } });
  }

  return Object.freeze({
    permissions(association: Association, action: string, resource: string | null) {
      assertProduct(association.productId);
      const { subject, revision: platformRevision, authorized, ownerMissing } = association;
      const definition = VXTPL_OPERATIONS_ACTIONS.find(candidate => candidate.id === action);
      if (!definition || (definition.resourceType === null) !== (resource === null) || resource === "") {
        throw new Error("Invalid workforce permission target");
      }
      const resourceType = definition.resourceType;
      const target = { ...binding, sub: subject, action, resourceKey: resource ?? "" };
      return {
        async current() {
          const db = await getPrismaClient();
          const grant = authorized && !ownerMissing
            ? await db.workforceGrant.findUnique({ where: { target }, select: { id: true } })
            : null;
          const scopes: Record<string, readonly string[]> = {};
          if (grant && resourceType !== null && resource !== null) scopes[resourceType] = [resource];
          return {
            context,
            subject,
            platformRevision,
            platformEligibility: authorized && !ownerMissing ? "allowed" as const : "denied" as const,
            roleRevision: grant?.id ?? "absent",
            roles: [],
            actions: grant ? [action] : [],
            scopes,
          };
        },
        async resourceAllowed(fact: { readonly scopes: Readonly<Record<string, readonly string[]>> }, target: Resource) {
          return target.type === resourceType && target.key === resource &&
            fact.scopes[target.type]?.includes(target.key) === true;
        },
        audit(event: { readonly result: "allowed" | "denied" | "unavailable"; readonly stamp: string }) {
          return append({ sub: subject, action, resourceKey: resource, stage: "local",
            result: event.result, platformRevision, permissionStamp: event.stamp });
        },
      };
    },
    audit(event: WorkforceDecision) {
      assertProduct(event.productId);
      return append({ sub: event.subject, action: event.action, resourceKey: event.resource, stage: "workforce",
        result: event.result, platformRevision: event.revision });
    },
  });
}
