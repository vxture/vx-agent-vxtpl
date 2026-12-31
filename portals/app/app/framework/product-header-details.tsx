"use client";

import { createContext, useContext, useEffect, type Dispatch, type SetStateAction } from "react";
import { usePathname } from "next/navigation";

export type HeaderDetails = { pathname: string; labels: readonly string[] };
export const ProductHeaderDetailsContext = createContext<Dispatch<SetStateAction<HeaderDetails | null>> | null>(null);

/** Adds optional page-owned labels after the Launcher section name. */
export function ProductHeaderDetails({ labels }: { labels: readonly string[] }) {
  const pathname = usePathname();
  const setDetails = useContext(ProductHeaderDetailsContext);
  useEffect(() => {
    if (!setDetails) return;
    const details = { pathname, labels: labels.map(label => label.trim()).filter(Boolean) };
    setDetails(details);
    return () => setDetails(current => current === details ? null : current);
  }, [pathname, labels, setDetails]);
  return null;
}
