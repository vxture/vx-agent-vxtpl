import { productPlanes } from "../../../product-host/runtime";
export const dynamic = "force-dynamic";
export async function GET(request: Request): Promise<Response> {
  return (await productPlanes.dispatch("workforce", request))!;
}
