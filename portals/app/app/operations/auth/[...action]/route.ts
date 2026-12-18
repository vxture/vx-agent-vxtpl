import { productPlanes } from "../../../product-host/runtime";
export const dynamic = "force-dynamic";
async function handle(request: Request): Promise<Response> {
  return (await productPlanes.dispatch("workforce", request))!;
}
export { handle as GET, handle as POST };
