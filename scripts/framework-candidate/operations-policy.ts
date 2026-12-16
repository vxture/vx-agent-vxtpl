import type { WorkforceAssociation, WorkforceAudit, WorkforcePolicy } from "@vxturestudio/app-framework-server";
import { createProductPermissionResolver, ProductPermissionError, type ProductPermissionPort } from "@vxturestudio/app-framework-server/operations";
import { VXTPL_OPERATIONS_ACTIONS } from "../../portals/app/app/product-host/operations-directory.js";
import type { ProductRegistration, ProductRegistrationSource } from "../../portals/app/app/product-host/registration.js";

/** Local grants/storage remain product owned. No central owner-to-operator conversion. */
export function createVxtplOperationsPolicy(input: {
  readonly source: ProductRegistrationSource;
  readonly registration: ProductRegistration;
  readonly permissions: (association: WorkforceAssociation, action: string, resource: string | null) => ProductPermissionPort;
  readonly audit: (event: WorkforceAudit) => Promise<void>;
}): WorkforcePolicy {
  const reg = input.registration;
  if (reg.plane !== "workforce" || !input.source.current(reg)) throw Error("Independent operations registration required");
  return Object.freeze({
    async permits(raw: WorkforceAssociation, action: string, resource: string | null) {
      const association = Object.freeze({ ...raw });
      if (!association.authorized || association.ownerMissing || association.productId !== reg.productId || !input.source.current(reg)) return false;
      const definition = VXTPL_OPERATIONS_ACTIONS.find(item => item.id === action);
      if (!definition || (definition.resourceType === null) !== (resource === null)) return false;
      const port = input.permissions(association, definition.id, resource);
      const resolver = createProductPermissionResolver(VXTPL_OPERATIONS_ACTIONS, {
        async current() {
          if (!input.source.current(reg)) throw new ProductPermissionError("unavailable");
          const fact = await port.current();
          if (!input.source.current(reg) || fact.subject !== association.subject || fact.platformRevision !== association.revision ||
            fact.context.plane !== "workforce" || fact.context.partition !== reg.namespace || fact.context.scopeKey !== reg.productId ||
            fact.context.generation !== reg.generation || fact.context.bindingRevision !== String(reg.generation)) throw new ProductPermissionError("context_changed");
          return fact;
        },
        resourceAllowed: (fact, target) => port.resourceAllowed(fact, target),
        audit: event => port.audit(event),
      });
      try {
        const target = resource === null ? null : { type: definition.resourceType!, key: resource };
        if (definition.effect === "query") await resolver.read(action, target, async () => undefined);
        else {
          const before = await resolver.commandFence(action, target), after = await resolver.commandFence(action, target);
          if (before.stamp !== after.stamp) throw new ProductPermissionError("context_changed");
        }
        return input.source.current(reg);
      } catch (error) {
        if (error instanceof ProductPermissionError && error.code === "denied") return false;
        throw error;
      }
    },
    audit: (event: WorkforceAudit) => input.audit(event),
  });
}
