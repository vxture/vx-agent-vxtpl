import type { ReactNode } from "react";
import { ContentWidthContainer } from "../ds";

export function ProductContent({ children, className = "", full = false }: {
  children: ReactNode;
  className?: string;
  full?: boolean;
}) {
  return (
    <main className={`w-full min-w-0 flex-1 ${className}`} data-full={full || undefined}>
      {full ? children : <ContentWidthContainer gutter="page">{children}</ContentWidthContainer>}
    </main>
  );
}
