import { createHash } from "node:crypto";
import { customerSessionCookieName } from "../auth/lib/session-cookie-name";
import { oidcClientAuthorization } from "../auth/lib/client-auth";

export type ProductPlane = "customer" | "workforce";
type Environment = Readonly<Record<string, string | undefined>>;
export interface ProductRegistration {
  readonly plane: ProductPlane;
  readonly productCode: string;
  readonly productId: string | null;
  readonly deploymentId: string;
  readonly environment: "stable" | "beta";
  readonly generation: number;
  readonly namespace: string;
  readonly issuer: string;
  readonly clientId: string;
  readonly appOrigin: string;
  readonly redirectUri: string;
  readonly postLogoutRedirectUri: string;
  readonly cookieName: string;
  readonly sessionTtlSeconds: number;
  readonly requestWorkforcePhone?: true;
}
export type RegistrationRead = { readonly status: "ready"; readonly registration: ProductRegistration } |
  { readonly status: "unconfigured" | "invalid"; readonly plane: ProductPlane };

const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const text = (value: string | undefined) => typeof value === "string" && value.length > 0 && value.length <= 2048 && value.trim() === value && !/[\u0000-\u0020\u007f]/.test(value);
function origin(raw: string | undefined, deployed: boolean): string {
  if (!raw) throw Error();
  const url = new URL(raw);
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/" ||
    url.protocol !== "https:" && !(url.protocol === "http:" && !deployed && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) throw Error();
  return url.origin;
}
function redirect(raw: string | undefined, appOrigin: string, pathname?: string): string {
  if (!raw) throw Error();
  const url = new URL(raw);
  if (url.origin !== appOrigin || url.username || url.password || url.search || url.hash || pathname && url.pathname !== pathname) throw Error();
  return url.href;
}
/** Host-only immutable registrations. Secret material is resolved at use, never in the snapshot. */
export function createProductRegistrationSource(productCode: string, readEnvironment: () => Environment) {
  if (!/^[a-z][a-z0-9_-]{0,31}$/.test(productCode)) throw Error("Invalid product code");
  const bindings = new WeakMap<ProductRegistration, { fingerprint: string; plane: ProductPlane }>();
  function parse(plane: ProductPlane): { read: RegistrationRead; credential?: string; fingerprint?: string } {
    if (plane !== "customer" && plane !== "workforce") throw Error("Invalid product plane");
    const env = readEnvironment(), workforce = plane === "workforce", prefix = workforce ? "WORKFORCE_" : "";
    const enabled = env[prefix + "OIDC_RP_ENABLED"];
    if (enabled === undefined || enabled === "off" || enabled === "") return { read: Object.freeze({ status: "unconfigured", plane }) };
    if (enabled !== "on") return { read: Object.freeze({ status: "invalid", plane }) };
    const fields = ["VXTPL_DEPLOYMENT_ID", prefix + "OIDC_ISSUER", prefix + "OIDC_CLIENT_ID", prefix + "OIDC_CLIENT_SECRET", prefix + "OIDC_REDIRECT_URI", prefix + "OIDC_POST_LOGOUT_REDIRECT_URI", prefix + "CONFIG_GENERATION"];
    if (fields.some(key => !env[key]) || workforce && !env.WORKFORCE_PRODUCT_ID) return { read: Object.freeze({ status: "unconfigured", plane }) };
    try {
      const deployed = env.DEPLOY_STAGE === "production" || env.DEPLOY_STAGE === "beta";
      if (env.DEPLOY_STAGE && !["dev", "production", "beta"].includes(env.DEPLOY_STAGE)) throw Error();
      const deploymentId = env.VXTPL_DEPLOYMENT_ID!, clientId = env[prefix + "OIDC_CLIENT_ID"]!, credential = env[prefix + "OIDC_CLIENT_SECRET"]!;
      if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(deploymentId) || !text(clientId) || !text(credential)) throw Error();
      const appOrigin = origin(env.NEXT_PUBLIC_APP_URL, deployed), issuer = origin(env[prefix + "OIDC_ISSUER"], deployed);
      const authPrefix = workforce ? "/operations/auth" : "/auth";
      const redirectUri = redirect(env[prefix + "OIDC_REDIRECT_URI"], appOrigin, authPrefix + "/callback");
      const postLogoutRedirectUri = redirect(env[prefix + "OIDC_POST_LOGOUT_REDIRECT_URI"], appOrigin);
      const after = new URL(postLogoutRedirectUri).pathname;
      if (workforce ? after !== "/operations" && !after.startsWith("/operations/") : after === "/operations" || after.startsWith("/operations/")) throw Error();
      if (after.startsWith("/api/") || after === authPrefix || after.startsWith(authPrefix + "/")) throw Error();
      const rawGeneration = env[prefix + "CONFIG_GENERATION"]!, generation = Number(rawGeneration);
      const sessionTtlSeconds = Number(env[prefix + "RP_SESSION_TTL"] ?? "2592000");
      if (!/^[1-9][0-9]*$/.test(rawGeneration) || !Number.isSafeInteger(generation) || !Number.isSafeInteger(sessionTtlSeconds) || sessionTtlSeconds < 60 || sessionTtlSeconds > 2592000) throw Error();
      const customerCookieName = customerSessionCookieName({
        RP_SESSION_COOKIE_NAME: env.RP_SESSION_COOKIE_NAME, NEXT_PUBLIC_APP_URL: appOrigin,
      }, true);
      const cookieName = workforce
        ? env.WORKFORCE_RP_SESSION_COOKIE_NAME ?? (appOrigin.startsWith("https:") ? "__Host-" : "") + "vx_" + productCode + "_workforce"
        : customerCookieName;
      if (!/^(?:__Host-)?[A-Za-z0-9_-]{1,64}$/.test(cookieName) || cookieName.startsWith("__Host-") !== appOrigin.startsWith("https:")) throw Error();
      const productId = workforce ? env.WORKFORCE_PRODUCT_ID! : null;
      if (workforce && (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(productId!) ||
        clientId === env.OIDC_CLIENT_ID || credential === env.OIDC_CLIENT_SECRET || cookieName === customerCookieName)) throw Error();
      const config = { plane, productCode, productId, deploymentId, environment: env.DEPLOY_STAGE === "beta" ? "beta" as const : "stable" as const, generation, issuer, clientId, appOrigin, redirectUri, postLogoutRedirectUri, cookieName, sessionTtlSeconds };
      const phoneScope = workforce ? env.WORKFORCE_OIDC_REQUEST_PHONE : undefined;
      if (phoneScope && phoneScope !== "on" && phoneScope !== "off") throw Error();
      const scopedConfig = phoneScope === "on" ? { ...config, requestWorkforcePhone: true as const } : config;
      const fingerprint = digest([scopedConfig, credential]);
      const registration = Object.freeze({ ...scopedConfig, namespace: fingerprint });
      bindings.set(registration, { fingerprint, plane });
      return { read: Object.freeze({ status: "ready", registration }), credential, fingerprint };
    } catch { return { read: Object.freeze({ status: "invalid", plane }) }; }
  }
  function current(registration: ProductRegistration): boolean {
    const known = bindings.get(registration);
    return !!known && parse(known.plane).fingerprint === known.fingerprint;
  }
  return Object.freeze({
    read: (plane: ProductPlane): RegistrationRead => parse(plane).read,
    current,
    async authorization(registration: ProductRegistration): Promise<string> {
      const known = bindings.get(registration), latest = known ? parse(known.plane) : null;
      if (!known || latest?.fingerprint !== known.fingerprint || !latest.credential) throw Error("Product registration is unavailable");
      return oidcClientAuthorization({ clientId: registration.clientId, clientSecret: latest.credential });
    },
  });
}
export type ProductRegistrationSource = ReturnType<typeof createProductRegistrationSource>;
