import type { ReactNode } from "react";
import { BRAND } from "@vxtpl/shared/brand";
import { ShellBrand, ShellFullscreenToggle, ShellIconGroup, StatusBadge } from "../ds";
import { ProductSession, SessionControl, SessionScope } from "../session-control";
import { ProductHeaderSearch } from "./product-header-search";
import { ProductNavigation } from "./product-navigation";
import { productRoutes } from "./product-experience";
import "./product-framework.css";

export function ProductHeaderFrame({ leading, navigation, tools, variant = "workspace" }: {
  leading: ReactNode;
  navigation?: ReactNode;
  tools: ReactNode;
  variant?: "workspace" | "canvas";
}) {
  return (
    <header className="product-framework-header" data-variant={variant}>
      <div className="product-framework-leading">{leading}</div>
      {navigation}
      <div className="product-framework-tools">{tools}</div>
    </header>
  );
}

type ProductHeaderProps = { actions?: ReactNode } & (
  | { plane?: "customer"; assistant?: ReactNode; sessionRevision?: number }
  | { plane: "workforce"; account: ReactNode }
);

export function ProductHeader(props: ProductHeaderProps) {
  const workforce = props.plane === "workforce";
  const header = (
    <ProductHeaderFrame
      leading={
        <>
          <ShellBrand href={workforce ? "/operations" : productRoutes.home} logoSrc="/logo.svg" label={BRAND.displayName} />
          {workforce ? <StatusBadge tone="warning" icon={false}>ADMIN</StatusBadge> : <SessionScope />}
        </>
      }
      navigation={!workforce && <ProductNavigation />}
      tools={
        <>
          {!workforce && <ProductHeaderSearch />}
          {!workforce && props.assistant && <ShellIconGroup label="Assistant">{props.assistant}</ShellIconGroup>}
          <ShellIconGroup label="Display controls" className="product-display-controls">
            {props.actions}
            <ShellFullscreenToggle targetId="product" className="product-display-control"
              enterLabel="Enter fullscreen" exitLabel="Exit fullscreen" />
          </ShellIconGroup>
          {workforce ? props.account : <SessionControl />}
        </>
      }
    />
  );
  return workforce ? header : <ProductSession key={props.sessionRevision}>{header}</ProductSession>;
}
