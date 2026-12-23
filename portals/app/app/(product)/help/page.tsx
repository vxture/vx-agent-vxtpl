import { requireProductPage, type ProductPageQuery } from "../../access/require-product-page";
import { productRoutes } from "../../framework/product-experience";
import { HelpView } from "./help-view";

export default async function HelpPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.help, searchParams);
  return <HelpView />;
}
