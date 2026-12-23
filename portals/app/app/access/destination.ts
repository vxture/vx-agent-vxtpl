import { signInFailure } from "@vxturestudio/app-framework/contracts";
import { customerNavigation } from "../framework/product-experience";

export type { SignInFailure as GateFailure } from "@vxturestudio/app-framework/contracts";
export const gateDestination = customerNavigation.destination;
export const gateLoginHref = customerNavigation.signInHref;
export const gateFailureHref = customerNavigation.failureHref;
export const gateFailure = signInFailure;
