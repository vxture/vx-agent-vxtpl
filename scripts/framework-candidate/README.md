# AF06 Vxtpl migration candidate

These product-owned adapters are staged for review, not mounted in the application. They import the four planned framework package contracts; the product dependency manifest must not point at unpublished versions or local paths.

- ai-store.ts: PostgreSQL CAS. Apply reviewed product DDL through db-init before mounting. Do not initialize tables at runtime.
- planes.ts: independent customer/workforce registrations and secret accessors; missing workforce fails closed.
- bootstrap.ts: opens one product-owned Redis connection per startup and supplies it to the registered planes. Bind `openRedis` to `() => openIdentityRedis(process.env.REDIS_URL)` from the product host when wiring Node startup. Startup checks Redis before mounting and releases the connection with the mounts.
- operations-policy.ts: bind the workforce `permissions` and `audit` callbacks from the app's `createWorkforcePermissions` using the current workforce registration. The store reads explicit grants by deployment, product, operator, action and exact target. Apply the reviewed `0004_workforce_permission.sql` with db-init before mounting this store. Its runtime role can read grants and append audit decisions. The increment contains no grant data.
- ai-binding.ts: revalidate current server identity and product permissions before each AI operation. It never trusts a browser scope or falls back to customer credentials.

Use Node 24 and `scripts/framework-migration/verify-vt02.mjs` with the isolated installed FW candidate for adapter verification. Production adoption still requires registry packages, the trusted startup binding, and real per-plane registrations and authorization data.
