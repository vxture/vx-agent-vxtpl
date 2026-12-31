import { requireProductPage, type ProductPageQuery } from "../../../access/require-product-page";
import { productRoutes } from "../../../framework/product-experience";
import { ReleaseChecklist } from "./release-checklist";

export const dynamic = "force-dynamic";

export default async function ReleaseChecklistPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.releaseChecklist, searchParams);
  return <ReleaseChecklist />;
}
