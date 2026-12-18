import { EntryCard, type EntryAction } from "./entry-card";
import type { EntryLocale } from "./entry-copy";

export type AdministrationGateState = "anonymous" | "denied" | "unavailable";
const copies = {
  anonymous: ["\u5458\u5de5\u767b\u5f55", "\u4f7f\u7528\u5458\u5de5\u8d26\u53f7\u767b\u5f55\u5e76\u6821\u9a8c\u4ea7\u54c1\u7ba1\u7406\u6743\u9650", "Employee sign-in", "Sign in with your employee account and verify product administration access."],
  denied: ["\u9700\u8981\u4ea7\u54c1\u7ba1\u7406\u6743\u9650", "\u5f53\u524d\u8d26\u53f7\u6ca1\u6709\u4ea7\u54c1\u8fd0\u8425\u6216\u8fd0\u7ef4\u6743\u9650\uff0c\u8bf7\u8054\u7cfb\u4ea7\u54c1\u7ba1\u7406\u5458", "Administration access required", "This account has no product operations or maintenance permission. Contact the product administrator."],
  unavailable: ["\u6388\u6743\u6682\u4e0d\u53ef\u7528", "\u6682\u65f6\u65e0\u6cd5\u786e\u8ba4\u7ba1\u7406\u6743\u9650\uff0c\u8bf7\u7a0d\u540e\u91cd\u65b0\u68c0\u67e5", "Authorization unavailable", "Administration access cannot be verified. Retry in a moment."],
} as const;

/** Only adapts employee-access copy; all gate geometry and actions reuse EntryCard. */
export function AdministrationGate({ state, locale, productName, actions }: {
  state: AdministrationGateState;
  locale: EntryLocale;
  productName: string;
  actions: readonly EntryAction[];
}) {
  return <EntryCard productName={productName} locale={locale}
    status={state === "anonymous" ? "signin" : "unavailable"} copy={copies[state]} actions={actions} />;
}
