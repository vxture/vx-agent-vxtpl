import { customerIdentity } from "../../../product-host/runtime";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return await customerIdentity.route(request) ?? new Response(null, {
    status: 503, headers: { "cache-control": "no-store" },
  });
}
