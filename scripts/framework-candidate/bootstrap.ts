import { createProductBootstrap } from "../../portals/app/app/product-host/bootstrap.js";
import { mountRegisteredVxtplPlanes } from "./registered-planes.js";

/** Call once from trusted product server startup after approved package adoption. */
export function createVxtplIdentityBootstrap(input: Parameters<typeof mountRegisteredVxtplPlanes>[0] & {
  readonly customerMode: "legacy" | "registered";
}) {
  if (input.customerMode === "registered" && !input.customer || input.customerMode === "legacy" && input.customer) throw Error("Customer runtime mode and ports must agree");
  const planes = Object.freeze([...(input.customer ? ["customer" as const] : []), ...(input.workforce ? ["workforce" as const] : [])]);
  return createProductBootstrap({ source: input.source, host: input.host, selected: () => planes,
    install: async () => mountRegisteredVxtplPlanes(input),
  });
}
