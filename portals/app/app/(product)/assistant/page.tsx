import { BRAND } from "@vxtpl/shared/brand";
import { requireProductPage, type ProductPageQuery } from "../../access/require-product-page";
import { productRoutes } from "../../framework/product-experience";

export const metadata = { title: `\u8d85\u7ea7\u5c0f\u5f71 \u00b7 ${BRAND.displayName}` };

// The workspace layout presents the same assistant instance in the canvas.
export default async function AssistantPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.assistant, searchParams);
  return null;
}
