import { productPageDestination, requireProductPage, type ProductPageQuery } from "../access/require-product-page";
import { productRoutes } from "../framework/product-experience";
import { DeckPage } from "./deck/deck-page";

export const dynamic = "force-dynamic";

export default async function PlayPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.play, searchParams);
  return <DeckPage destination={await productPageDestination(productRoutes.play, searchParams)} />;
}
