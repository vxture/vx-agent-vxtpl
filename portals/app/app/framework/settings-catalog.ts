import type { ProductModuleDefinition } from "@vxturestudio/app-framework/shell";
import type { IconName, ShellNavSection } from "@vxture/design-system";
import { examplePresentation } from "./example-presentation";
import { productExperience, productRoutes } from "./product-experience";

export const settingsTitle = "\u914d\u7f6e\u7ba1\u7406";
const settingsOverviewLabel = "\u914d\u7f6e\u603b\u89c8";

const example = productExperience.example ? examplePresentation.settings : undefined;

const settingsGroups = [
  {
    id: "scope",
    label: "\u5de5\u4f5c\u7a7a\u95f4",
    items: [
      {
        id: "workspace",
        label: "\u5f53\u524d\u7a7a\u95f4",
        description: "\u67e5\u770b\u5f53\u524d\u79df\u6237\u548c\u5de5\u4f5c\u7a7a\u95f4",
        icon: "workspace",
      },
      {
        id: "roles",
        label: "\u6211\u7684\u89d2\u8272",
        description: "\u67e5\u770b\u5f53\u524d\u8d26\u53f7\u5728\u79df\u6237\u548c\u5de5\u4f5c\u7a7a\u95f4\u4e2d\u7684\u89d2\u8272",
        icon: "user",
      },
    ],
  },
  {
    id: "product",
    label: "\u4ea7\u54c1\u914d\u7f6e",
    items: [
      {
        id: "product",
        label: "\u4ea7\u54c1\u4fe1\u606f",
        description: "\u67e5\u770b\u4ea7\u54c1\u540d\u79f0\u548c\u9ed8\u8ba4\u8bed\u8a00",
        icon: "info",
      },
      ...(example ? [example] : []),
    ],
  },
] as const satisfies readonly {
  id: string;
  label: string;
  items: readonly { id: string; label: string; description: string; icon: IconName }[];
}[];

type BuiltInSettingsItem = Exclude<(typeof settingsGroups)[number]["items"][number], NonNullable<typeof example>>;
export type BuiltInSettingsSection = BuiltInSettingsItem["id"];

type SettingsItem = (typeof settingsGroups)[number]["items"][number];
export type SettingsSection = SettingsItem["id"];

export function settingsHref(section: SettingsSection) {
  return `${productRoutes.settings}/${section}`;
}

const overview = {
  id: "settings", label: settingsTitle, icon: "settings", href: productRoutes.settings,
  description: "\u67e5\u770b\u5de5\u4f5c\u7a7a\u95f4\u548c\u4ea7\u54c1\u914d\u7f6e",
  kind: "overview", shell: "workspace", navigation: false, loginReturn: true,
} as const;

const groups = settingsGroups.map(group => ({
  id: group.id, title: group.label, brandPosition: "none" as const,
  items: group.items.map((item: SettingsItem) => ({ ...item, href: settingsHref(item.id) })),
}));
export const settingsItems = groups.flatMap(group => group.items);

export const settingsModule = {
  id: overview.id, label: overview.label,
  pages: [overview, ...settingsItems.map(({ id, href, label, description, icon }) => ({
    href, label, description, icon, id: `settings-${id}`, parentId: overview.id, kind: "detail" as const,
    shell: overview.shell, navigation: false, loginReturn: true as const,
  }))],
} satisfies ProductModuleDefinition;

export const settingsSidebarSections: ShellNavSection[] = [
  { id: "settings-home", title: settingsOverviewLabel, items: [{ href: overview.href, label: overview.label, icon: overview.icon }] },
  ...groups.map(({ items, ...group }) => ({
    ...group, items: items.map(({ href, label, icon }) => ({ href, label, icon })),
  })),
];

export const settingsOverviewItems = settingsItems.map(({ href, label, description, icon }) => ({ href, label, description, icon }));
