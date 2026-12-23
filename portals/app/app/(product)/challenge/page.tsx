import { redirect } from "next/navigation";
import { productRoutes } from "../../framework/product-experience";
import { productPageDestination, requireProductPage, type ProductPageQuery } from "../../access/require-product-page";

export default async function ChallengeRedirect({
  searchParams,
}: {
  searchParams: Promise<ProductPageQuery>;
}): Promise<never> {
  await requireProductPage("/challenge", searchParams);
  redirect(await productPageDestination(productRoutes.play, searchParams));
}
