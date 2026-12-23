import { requireProductPage, type ProductPageQuery } from "../../access/require-product-page";
import { productRoutes } from "../../framework/product-experience";

// The product layout hosts the shared conversation and its task results.
export default async function ChatPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.chat, searchParams);
  return null;
}
