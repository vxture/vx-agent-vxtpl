import { registeredCallbackResponse } from "../../../access/registered-callback";
import { handleWorkforceRoute } from "../../../product-host/runtime";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const response = await handleWorkforceRoute(request);
  return new URL(request.url).pathname === "/operations/auth/callback"
    ? registeredCallbackResponse(response, failure => `/operations?result=${failure}`)
    : response;
}

export { handleWorkforceRoute as POST };
