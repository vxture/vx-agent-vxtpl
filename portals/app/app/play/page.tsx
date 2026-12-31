import { productPageDestination, requireProductPage, type ProductPageQuery } from "../access/require-product-page";
import { productRoutes } from "../framework/product-experience";
import { isCallerError, resolveGameEntitledCaller } from "../game/api-caller";
import { readGameContext } from "../game/read-context";
import { DeckPage } from "./deck/deck-page";

export const dynamic = "force-dynamic";

export default async function PlayPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.play, searchParams);
  const caller = await resolveGameEntitledCaller();
  const destination = await productPageDestination(productRoutes.play, searchParams);
  if (isCallerError(caller)) return <DeckPage destination={destination} />;
  const initialContext = await readGameContext(caller).catch(() => null);
  const deckKey = initialContext ? caller.session.scopeKey : `${caller.session.scopeKey}:fallback`;
  return <DeckPage key={deckKey} destination={destination} initialContext={initialContext} />;
}
