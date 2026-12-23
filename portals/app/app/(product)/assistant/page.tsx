import { BRAND } from "@vxtpl/shared/brand";
import { requireProductPage, type ProductPageQuery } from "../../access/require-product-page";
import { productRoutes } from "../../framework/product-experience";

export const metadata = { title: `\u534f\u4f5c\u7a7a\u95f4 \u00b7 ${BRAND.displayName}` };

// The workspace layout presents the same assistant instance in the canvas.
export default async function AssistantPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.assistant, searchParams);
  return null;
}
