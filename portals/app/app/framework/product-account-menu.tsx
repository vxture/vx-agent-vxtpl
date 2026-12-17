"use client";

import type { ComponentProps } from "react";
import { Button, ShellUserMenu } from "../ds";
import { DisplayPreferences } from "./display-preferences";

type ProductAccountMenuProps = { user: ComponentProps<typeof ShellUserMenu>["user"] } & (
  | { signIn: string; signOut?: never }
  | { signOut: string; signIn?: never }
);

export function ProductAccountMenu({ user, signIn, signOut }: ProductAccountMenuProps) {
  return (
    <ShellUserMenu
      user={user}
      openLabel="用户面板"
      triggerClassName="product-account-trigger"
      settings={<DisplayPreferences />}
      links={signIn ? [{ key: "signin", label: "登录", href: signIn, icon: "sign-in" }] : undefined}
      extras={signOut ? (
        <form method="post" action={signOut}>
          <Button type="submit" variant="ghost">退出登录</Button>
        </form>
      ) : undefined}
    />
  );
}
