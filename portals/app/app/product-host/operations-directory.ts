/** Product-owned operations actions. A platform owner still needs an explicit local grant. */
export const VXTPL_OPERATIONS_ACTIONS = Object.freeze([
  { id: "resources.read", roles: ["operator"], resourceType: null, effect: "query" },
  { id: "usage.read", roles: ["operator"], resourceType: null, effect: "query" },
  { id: "costs.read", roles: ["operator"], resourceType: null, effect: "query" },
  { id: "members.read", roles: ["operator"], resourceType: null, effect: "query" },
  { id: "members.events", roles: ["operator"], resourceType: null, effect: "query" },
  { id: "members.grant", roles: ["operator"], resourceType: "operator", effect: "command" },
  { id: "members.revoke", roles: ["operator"], resourceType: "operator", effect: "command" },
  { id: "members.transfer", roles: ["operator"], resourceType: "operator", effect: "command" },
  { id: "integration.read", roles: ["operator"], resourceType: null, effect: "query" },
  { id: "integration.execute", roles: ["operator"], resourceType: null, effect: "command" },
  { id: "configuration.read", roles: ["operator"], resourceType: "configuration", effect: "query" },
  { id: "configuration.manage", roles: ["operator"], resourceType: "configuration", effect: "command" },
  { id: "roles.read", roles: ["operator"], resourceType: null, effect: "query" },
  { id: "roles.manage", roles: ["operator"], resourceType: null, effect: "command" },
  { id: "audit.read", roles: ["operator"], resourceType: "audit", effect: "query" },
  { id: "audit.export", roles: ["operator"], resourceType: "audit", effect: "query" },
].map(action => Object.freeze({ ...action, roles: Object.freeze(action.roles), effect: action.effect as "query" | "command" })));
