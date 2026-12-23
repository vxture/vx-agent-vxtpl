"use client";

import { createCustomerGateCheck, CustomerGatePage } from "@vxturestudio/app-framework/gates/react";
import { manageSubscriptionUrl, subscribeUrl, workspaceSelectionUrl } from "../entitlement/deeplink";
import { customerGateState } from "./customer-gate-state";
import { customerNavigation, productRoutes, showTenantPlatformOverview } from "../framework/product-experience";
import type { GateFailure } from "./destination";
import type { AccessState } from "./types";
import type { usePublicEntryChrome } from "./public-entry-chrome";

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
  return <CustomerGatePage {...chrome} check={isOverview ? checkOverview : checkAccess}
    navigation={customerNavigation} destination={destination} failure={failure}
    positioning={positioning}
    descriptionSecondary="Your work, connected"
    routes={{ workspace: workspaceSelectionUrl(), activate: subscribeUrl(), subscription: manageSubscriptionUrl("renew") }}
  />;
}
