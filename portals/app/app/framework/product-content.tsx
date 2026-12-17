import type { ReactNode } from "react";
import { ContentWidthContainer } from "../ds";
import "./product-framework.css";

export function ProductContent({ children, className = "", full = false }: {
  children: ReactNode;
  className?: string;
  full?: boolean;
}) {
  return (
    <main className={`product-framework-content ${className}`} data-full={full || undefined}>
      {full ? children : <ContentWidthContainer gutter="page">{children}</ContentWidthContainer>}
    </main>
  );
}
