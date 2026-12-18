import { BRAND } from "@vxtpl/shared/brand";
import { ShellBrand } from "../ds";
import { SessionTierBadge } from "../session-control";
import type { ReactNode } from "react";

/** Shared identity styling; each header variant owns its menu and tools. */
export function ProductBrand({ href, authenticated = false, tag }: { href: string; authenticated?: boolean; tag?: ReactNode }) {
  return <div className="product-header-group product-brand-group" data-header-group="2">
    <ShellBrand href={href} logoSrc="/logo.svg" label={authenticated ? <>{BRAND.headerName}<span className="product-brand-description">{" "}{BRAND.headerDescription}</span></> : BRAND.displayName} labelClassName="product-brand-text" />
    {tag ?? (authenticated && <SessionTierBadge />)}
  </div>;
}
