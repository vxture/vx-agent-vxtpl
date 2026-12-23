/**
 * Returns ordinary product pages to the gate when a live session ends.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Session
 * @author AI-Generated
 * @date 2026-11-26
 */

"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SESSION_REVOKED_EVENT } from "../auth/session-events-client";
import { productGateHref, productRoutes } from "../framework/product-experience";
import { useProductSession } from "../session-control";

export function SessionExit({ workspace = false }: { workspace?: boolean }) {
  const pathname = usePathname();
  const session = useProductSession();
  const assistantRecovery = workspace && (pathname === productRoutes.chat || pathname === productRoutes.assistant);
  useEffect(() => {
    if (assistantRecovery) return;

    function onRevoked() {
      const { pathname, search, hash } = window.location;
      window.location.replace(productGateHref(pathname + search + hash));
    }
    if (workspace && session?.authenticated === false) {
      onRevoked();
      return;
    }
    window.addEventListener(SESSION_REVOKED_EVENT, onRevoked);
    return () => window.removeEventListener(SESSION_REVOKED_EVENT, onRevoked);
  }, [assistantRecovery, session, workspace]);
  return null;
}
