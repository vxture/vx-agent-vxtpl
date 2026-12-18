# AF06 Vxtpl migration candidate

The AI adapters in this directory are staged for review. The App identity adapters now live under portals/app/app/product-host and use the published App RC pair.

- ai-store.ts: PostgreSQL CAS. Apply reviewed product DDL through db-init before mounting. Do not initialize tables at runtime.
- planes.ts: independent customer/workforce registrations and secret accessors; missing workforce fails closed.
- app/product-host/registered-bootstrap.ts: opens one product-owned Redis connection per startup and supplies it to the registered planes. Node startup supplies the product Redis connection. Startup checks Redis before mounting and releases the connection with the mounts.
- app/product-host/operations-policy.ts: bind the workforce `permissions` and `audit` callbacks from the app's `createWorkforcePermissions` using the current workforce registration. The store reads explicit grants by deployment, product, operator, action and exact target. Apply the reviewed `0004_workforce_permission.sql` with db-init before mounting this store. Its runtime role can read grants and append audit decisions. The increment contains no grant data.
- ai-binding.ts: revalidate current server identity and product permissions before each AI operation. It never trusts a browser scope or falls back to customer credentials.

Use Node 24 and `scripts/framework-migration/verify-vt02.mjs` with the isolated installed FW candidate for adapter verification. Production adoption requires a stable package cohort and real per-plane registrations and authorization data.
