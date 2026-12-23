"use client";

import { createCustomerGateCheck, CustomerGatePage } from "@vxturestudio/app-framework/gates/react";
import { subscribeUrl } from "../entitlement/deeplink";
import { customerGateState } from "./customer-gate-state";
import { customerNavigation, productRoutes, showTenantPlatformOverview } from "../framework/product-experience";
import type { GateFailure } from "./destination";
import type { AccessState } from "./types";
import type { usePublicEntryChrome } from "./public-entry-chrome";

const CONSOLE = (process.env.NEXT_PUBLIC_CONSOLE_URL ?? "https://console.vxture.com").replace(/\/$/, "");

const checkAccess = createCustomerGateCheck(body => customerGateState(body as AccessState));
const checkOverview = createCustomerGateCheck(body => {
  const state = body as AccessState;
  return state.status === "authenticated" ? null : customerGateState(state);
});

export function ProductGate({ chrome, destination, failure, positioning }: {
  chrome: ReturnType<typeof usePublicEntryChrome>;
  destination: string;
  failure?: GateFailure;
  positioning: string;
}) {
  const isOverview = showTenantPlatformOverview && new URL(destination, "https://product.invalid").pathname === productRoutes.platformCheck;
  const subscription = subscribeUrl();
  return <CustomerGatePage {...chrome} check={isOverview ? checkOverview : checkAccess}
    navigation={customerNavigation} destination={destination} failure={failure}
    positioning={positioning}
    descriptionSecondary="Your work, connected"
    routes={{ workspace: CONSOLE, activate: subscription, subscription }}
  />;
}
