"use client";

import { resolveGate, type CustomerGateState, type GateLocale } from "@vxturestudio/app-framework/gates";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ds";

export type RecoveryAction = { label: string } & (
  | { href: string; newTab?: boolean }
  | { onClick: () => void }
);

export function RecoveryDialog({ status, actions, locale, onDismiss }: {
  status: CustomerGateState;
  actions: readonly RecoveryAction[];
  locale: GateLocale;
  onDismiss?: () => void;
}) {
  const copy = resolveGate({ plane: "customer", state: status }, locale);
  return (
    <Dialog open onOpenChange={open => { if (!open) onDismiss?.(); }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader aria-busy={copy.busy}>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.hint}</DialogDescription>
        </DialogHeader>
        {actions.length > 0 && <DialogFooter>
          {actions.map((action, index) => {
            const variant = index === 0 ? "default" : "outline";
            return "href" in action ? (
              <Button key={action.label} variant={variant} nativeButton={false}
                render={<a href={action.href} target={action.newTab ? "_blank" : undefined} rel={action.newTab ? "noopener noreferrer" : undefined} />}>
                {action.label}
              </Button>
            ) : <Button key={action.label} type="button" variant={variant} onClick={action.onClick}>{action.label}</Button>;
          })}
        </DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
