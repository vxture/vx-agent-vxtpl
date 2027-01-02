import { createProductAccessNavigation } from "@vxturestudio/app-framework/contracts";
import profile from "../../product.config.json";
import { parseHeadlineSettings, type HeadlineSettings } from "./headline-rotation";

type HomeMode = "overview" | "direct";

interface ProductExperience {
  readonly homeMode: HomeMode;
  readonly homeHeadline: HeadlineSettings;
  readonly directDestination: string;
  readonly example: { label: string; href: string } | null;
}

const config: Omit<ProductExperience, "homeMode" | "homeHeadline"> & {
  homeMode: string;
  homeHeadline?: unknown;
  tenantPlatformOverview?: unknown;
} = profile;

export const productRoutes = {
  landing: "/",
  home: "/home",
  work: "/home/work",
  play: "/play",
  chat: "/chat",
  assistant: "/assistant",
  gate: "/gate",
  platformCheck: "/platform-check",
  entitlementMatrix: "/entitlement-matrix",
  help: "/help",
  activity: "/home/activity",
  releaseChecklist: "/home/release-checklist",
  consultation: "/consultation",
  settings: "/settings",
  frameworks: "/system/frameworks",
} as const;

export function workRecordHref(id: string) {
  return `${productRoutes.work}/${encodeURIComponent(id)}`;
}

export function isWorkRecordId(id: string) {
  return /^[A-Za-z0-9_-]{1,128}$/.test(id);
}

export const showTenantPlatformOverview = config.tenantPlatformOverview === true;
export const openAssistantQuery = "assistant";
export const homeAssistantHref = `${productRoutes.home}?${openAssistantQuery}=open`;

export const productExperience: ProductExperience = {
  homeHeadline: parseHeadlineSettings(config.homeHeadline),
  homeMode: config.homeMode === "direct" ? "direct" : "overview",
  directDestination: [productRoutes.home, productRoutes.chat, config.example?.href].includes(config.directDestination)
    ? config.directDestination
    : productRoutes.home,
  example: config.example,
};

export function defaultProductPath(): string {
  return productExperience.homeMode === "direct" ? productExperience.directDestination : productRoutes.home;
}

export const customerNavigation = createProductAccessNavigation("customer", defaultProductPath());
export const workforceNavigation = createProductAccessNavigation("workforce");
export const productGateHref = customerNavigation.gateHref;
