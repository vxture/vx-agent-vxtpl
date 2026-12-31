import type { ReactNode } from "react";
import { BRAND } from "@vxtpl/shared/brand";
import { AppTheme } from "./ds";
import "./globals.css";
import "./styles/product-header.css";

export const metadata = {
  title: BRAND.displayName,
  description: `${BRAND.displayName} - a Vxture product`,
  icons: { icon: "/logo.svg" },
};

/**
 * The document, and nothing else.
 *
 * Route layouts select their own chrome. The public entry and gate use the
 * public header, and workspace routes use the header with workspace navigation.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={BRAND.defaultLocale} suppressHydrationWarning>
      <body>
        <AppTheme>{children}</AppTheme>
      </body>
    </html>
  );
}
