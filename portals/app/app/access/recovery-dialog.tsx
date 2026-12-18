/**
 * Modal entry state which preserves only the verified workspace's mounted UI.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Component
 * @author AI-Generated
 * @date 2026-11-25
 */

"use client";

import { useEffect, useId, useRef } from "react";
import { BRAND } from "@vxtpl/shared/brand";
import { useProductPreferences } from "../framework/product-preferences";
import { EntryCard, type EntryAction } from "./entry-card";
import type { EntryStatus } from "./entry-copy";
import type { DisplayIdentity } from "../auth/lib/display";

export function RecoveryDialog({ status, actions, identity }: {
  status: EntryStatus;
  actions: ReadonlyArray<EntryAction>;
  identity?: DisplayIdentity;
}) {
  const { locale } = useProductPreferences();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => { node?.close(); };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="vx-entry-recovery"
      aria-labelledby={title}
      onCancel={(event) => event.preventDefault()}
    >
      <EntryCard productName={BRAND.displayName} locale={locale} status={status} actions={actions} identity={identity} overlay titleId={title} />
    </dialog>
  );
}
