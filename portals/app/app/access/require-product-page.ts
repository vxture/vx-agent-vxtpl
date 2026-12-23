import { redirect } from "next/navigation";
import { productGateHref } from "../framework/product-experience";
import { readCustomerAccess } from "./customer-access.server";
import { gateDestination } from "./destination";
import { isThrough } from "./types";

export type ProductPageQuery = Record<string, string | string[] | undefined>;

export async function productPageDestination(pathname: string, searchParams?: Promise<ProductPageQuery>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams ?? {})) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined) query.append(key, item);
    }
  }
  const search = query.toString();
  return gateDestination(search ? `${pathname}?${search}` : pathname);
}

/** Check at the page because Next.js can reuse the shell on navigation. */
export async function requireProductPage(pathname: string, searchParams?: Promise<ProductPageQuery>) {
  if (isThrough(await readCustomerAccess())) return;
  redirect(productGateHref(await productPageDestination(pathname, searchParams)));
}
