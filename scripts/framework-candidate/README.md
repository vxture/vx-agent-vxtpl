# AF06 Vxtpl migration candidate

These product-owned adapters are staged for review, not mounted in the application. They import the four planned framework package contracts; the product dependency manifest must not point at unpublished versions or local paths.

- ai-store.ts: PostgreSQL CAS. Apply reviewed product DDL through db-init before mounting. Do not initialize tables at runtime.
- planes.ts: independent customer/workforce registrations and secret accessors; missing workforce fails closed.
- registered-planes.ts: preferred VT02 immutable registration composition using the shared registered App, isolated Redis namespace and current credential access. It requires real product ports and approved published dependencies before server bootstrap can mount it.
- operations-policy.ts: uses the shared product permission resolver and the product action directory. Platform association is not a local role grant; verified product/subject/revision, resource relations and before/after checks are required.
- bootstrap.ts: trusted lifecycle composition, customer legacy/registered mode agreement, single-flight startup, rotation checks and disposal. Production instrumentation must install it after approved package adoption; it is not automatically enabled.
- ai-binding.ts: revalidate current server identity and product permissions before each AI operation. It never trusts a browser scope or falls back to customer credentials.

Mode/skill requests require the optional `authorizeOptions(request, actor, originalSubmission)` product callback to return true. The adapter revalidates the current verified identity and scope before forwarding it; the AI runtime invokes this guard at submission and again before execution. An absent callback keeps legacy requests usable and denies commands carrying options. The executor receives immutable `context.submission.options` for the original task, including confirmation and cancellation. The product must supply its permitted mode list, skill catalogue and trusted risk/mandatory-confirmation policy; these settings grant no permissions. Cancellation keeps ordinary authorization and does not depend on continued option approval. These are candidate interfaces only, not live model/tool integration or mounted routes.

File references similarly require `authorizeAttachments(request, actor, originalSubmission)`. The candidate revalidates current identity/scope before forwarding the product storage permission check. Nonempty file references are denied when this port is absent. Verify ownership, exact metadata and current availability; read bytes through product storage in the executor. The framework only stores opaque references. No product upload route, storage service, parser or production dependency is installed by this candidate change.

Source and verification live in the private framework integration candidate until authorized package publication. No credentials, platform data or framework implementation is copied here. VT01 now aligns the product manifest, local version file, CI build/test and Docker base on Node24. These are local source changes until reviewed and deployed; framework dependencies and routes remain unmounted. See docs/70-workplan/62-vxtpl-staged-implementation.md.

VT02 adds actual operations auth/API host routes in the product. With no trusted registered runtime they return503/no-store. The candidate runtime is still unmounted, and the current customer RP remains active. Run pnpm verify:vt02 with FW_INSTALLED_CONSUMER pointing to an isolated installed tarball consumer to type-check the actual adapters (strict, no source aliases) and test signed synthetic OIDC sessions, permission isolation and revocation. These checks do not certify production SSO. See docs/70-workplan/63-vxtpl-vt02-identity.md.

The VT02 continuation wires actual customer auth routes and getAuthContext to
the product-owned customer identity port. VXTPL_IDENTITY_RUNTIME=registered
requires a mounted shared App for login/callback/logout/events/backchannel and
all current business session readers; absent runtime never falls back to the
legacy session. Next route/startup bundles share the product process host.
Candidate tests exercise both signed identity planes and backchannel revocation.
pnpm audit:identity --strict reports unavailable deployment conditions without
reading .env or exposing identifiers/secrets. See
docs/70-workplan/64-vxtpl-vt02-customer-cutover.md. Formal package installation,
production instrumentation wiring and actual platform acceptance remain open.
