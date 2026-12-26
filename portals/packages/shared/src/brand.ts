// Product brand constants - the single source of product identity. Everything
// that names the product (health payload, C2 entitlement lookups, C3 webhook
// product check, Atlas tenant attribution) reads productCode from here, never
// from OIDC_CLIENT_ID: the beta OIDC client is `vxtpl-beta` while the product
// code stays `vxtpl`, so deriving one from the other misidentifies the product
// on any non-prod stack. `scripts/init/rename-product.mjs` rewrites these two
// values when a new product repo is copied from vxtpl.
//
// productCode is PLUMBING (the platform key, owner-registered, rigid);
// displayName is BRAND (what a human sees, exemplar content). They diverge on
// purpose: the registration code stays `vxtpl` while the shell shows Vxtpl.
// Emberstorm is the challenge module within the product. The rename
// script reads the current displayName from this file, so a copy starts as
// its Title-Cased code and takes its own brand from here on.
export const BRAND = {
  productCode: "vxtpl",
  displayName: "Vxtpl",
  defaultLocale: "en",
  publicEntry: {
    customer: {
      positioning: "VXTPL · EMBERSTORM",
      description: "挑战反应速度，追踪每一次进步。",
      descriptionSecondary: "Test your reflexes. Track every improvement.",
    },
    workforce: {
      positioning: "VXTPL PRODUCT OPERATIONS",
      description: "检查接入与运行状态，管理产品配置和权限。",
      descriptionSecondary: "Verify integration and service health. Manage product settings and permissions.",
    },
  },
} as const;

export type Brand = typeof BRAND;
