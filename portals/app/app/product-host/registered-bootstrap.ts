import { createProductBootstrap } from "./bootstrap";
import { mountRegisteredProductPlanes, type RegisteredProductPorts } from "./registered-planes";

type MountInput = Parameters<typeof mountRegisteredProductPlanes>[0];
type IdentityConnection = Pick<RegisteredProductPorts, "redis"> & { dispose(): void };

/** Call once from trusted product server startup after approved package adoption. */
export function createProductIdentityBootstrap(input: Pick<MountInput, "source" | "host"> & {
  readonly customerMode: "legacy" | "registered";
  readonly customer?: Omit<NonNullable<MountInput["customer"]>, "redis">;
  readonly workforce?: Omit<NonNullable<MountInput["workforce"]>, "redis">;
  readonly openRedis: () => Promise<IdentityConnection>;
}) {
  if (input.customerMode === "registered" && !input.customer || input.customerMode === "legacy" && input.customer) throw Error("Customer runtime mode and ports must agree");
  const planes = Object.freeze([...(input.customer ? ["customer" as const] : []), ...(input.workforce ? ["workforce" as const] : [])]);
  return createProductBootstrap({ source: input.source, host: input.host, selected: () => planes,
    async install() {
      const connection = await input.openRedis();
      try {
        const mounts = mountRegisteredProductPlanes({
          source: input.source,
          host: input.host,
          customer: input.customer && { ...input.customer, redis: connection.redis },
          workforce: input.workforce && { ...input.workforce, redis: connection.redis },
        });
        return {
          dispose() {
            try { mounts.dispose(); }
            finally { connection.dispose(); }
          },
        };
      } catch (error) {
        connection.dispose();
        throw error;
      }
    },
  });
}
