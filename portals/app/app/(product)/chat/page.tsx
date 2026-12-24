import { redirect } from "next/navigation";
import { requireProductPage, type ProductPageQuery } from "../../access/require-product-page";
import { homeAssistantHref, productRoutes } from "../../framework/product-experience";

// Preserve bookmarks for the former standalone conversation.
export default async function ChatPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.chat, searchParams);
  redirect(homeAssistantHref);
}
