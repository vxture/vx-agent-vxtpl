import { workforceNavigation } from "../../../framework/product-experience";
import { handleWorkforceRoute } from "../../../product-host/runtime";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const response = await handleWorkforceRoute(request);
  if (new URL(request.url).pathname !== "/operations/auth/callback") return response;
  const { productBrowserCallback } = await import("@vxturestudio/app-framework-server");
  return productBrowserCallback(response, workforceNavigation);
}

export { handleWorkforceRoute as POST };
