# AF06 Vxtpl migration candidate

These product-owned adapters are staged for review, not mounted in the application. They import the four planned framework package contracts; the product dependency manifest must not point at unpublished versions or local paths.

- ai-store.ts: PostgreSQL CAS. Apply reviewed product DDL through db-init before mounting. Do not initialize tables at runtime.
- planes.ts: independent customer/workforce registrations and secret accessors; missing workforce fails closed.
- ai-binding.ts: revalidate current server identity and product permissions before each AI operation. It never trusts a browser scope or falls back to customer credentials.

Source and verification live in the private framework integration candidate until authorized package publication. No credentials, platform data or framework implementation is copied here. Runtime remains Node22 until the reviewed Node24 migration is applied consistently to CI/container/toolchain.
