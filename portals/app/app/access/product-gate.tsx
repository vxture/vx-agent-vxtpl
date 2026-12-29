"use client";

import { createCustomerGateCheck, CustomerGatePage } from "@vxturestudio/app-framework/gates/react";
import type { CustomerGateState } from "@vxturestudio/app-framework/gates";
import { manageSubscriptionUrl, subscribeUrl, workspaceSelectionUrl } from "../entitlement/deeplink";
import { customerGateState } from "./customer-gate-state";
import { customerNavigation } from "../framework/product-experience";
import type { GateFailure } from "./destination";
import type { AccessState } from "./types";
import type { usePublicEntryChrome } from "./public-entry-chrome";

const checkAccess = createCustomerGateCheck(body => customerGateState(body as AccessState));
const checkOverview = createCustomerGateCheck(body => customerGateState(body as AccessState, true));

export function ProductGate({ chrome, destination, failure, initialState, overview, positioning }: {
  chrome: ReturnType<typeof usePublicEntryChrome>;
  destination: string;
  failure?: GateFailure;
  initialState?: CustomerGateState;
  overview?: boolean;
  positioning: string;
}) {
  return <CustomerGatePage {...chrome} check={overview ? checkOverview : checkAccess}
    navigation={customerNavigation} destination={destination} failure={failure} initialState={initialState}
    positioning={positioning}
    descriptionSecondary="Your work, connected"
    routes={{ workspace: workspaceSelectionUrl(), activate: subscribeUrl(), subscription: manageSubscriptionUrl("renew") }}
  />;
}
