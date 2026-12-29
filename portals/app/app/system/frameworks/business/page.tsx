"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useShellInspectorTarget } from "@vxturestudio/app-framework/shell/react";
import {
  Button, DetailList, DetailRow, Drawer, SectionHeader, ShellPanelDock, ShellPanelToolbar, Stack, Textarea, UserIdentityInline, ViewHeader,
} from "@vxture/design-system";
import { ButtonLink } from "../../../ds";
import { productRoutes } from "../../../framework/product-experience";
import { FormPageTemplate } from "../../../framework/page-templates";

export default function BusinessSample() {
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const target = useShellInspectorTarget();
  const properties = (
    <DetailList labelWidth="compact">
      <DetailRow label="Draft characters"><output htmlFor="framework-draft">{draft.length}</output></DetailRow>
    </DetailList>
  );

  return (
    <>
      <FormPageTemplate header={<ViewHeader title="Business workspace" action={<>
        <ButtonLink href={productRoutes.frameworks} variant="ghost" size="sm">Framework catalogue</ButtonLink>
        {target === undefined && <Button ref={trigger} variant="outline" size="sm"
          aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>Show properties</Button>}
      </>} />} footer={<Button type="button" variant="outline" disabled={!draft} onClick={() => setDraft("")}>Clear draft</Button>}>
        <Stack gap="sm" role="region" aria-labelledby="draft-title">
          <SectionHeader title={<span id="draft-title">Draft</span>} divider={false} />
          <p className="text-body-small text-muted-foreground">
            Sample author <UserIdentityInline name="Vxtpl Design Team" avatarSrc="/logo.svg" />
          </p>
          <Textarea id="framework-draft" aria-label="Draft text" rows={8} value={draft}
            onChange={event => setDraft(event.target.value)} placeholder="Enter a draft" />
        </Stack>
      </FormPageTemplate>
      {target ? createPortal(
        <ShellPanelDock open width="full" aria-label="Properties">
          <ShellPanelToolbar title="Properties" />
          <div className="min-h-0 flex-1 overflow-auto p-md">{properties}</div>
        </ShellPanelDock>,
        target,
      ) : target === undefined && <Drawer open={open} title="Properties" closeLabel="Close properties"
        onClose={() => {
          setOpen(false);
          requestAnimationFrame(() => trigger.current?.focus());
        }}>
        {properties}
      </Drawer>}
    </>
  );
}
