import { BRAND } from "@vxtpl/shared/brand";
import { DetailList, DetailRow, SectionHeader, ViewHeader } from "@vxture/design-system";
import { Stack } from "@vxture/design-system/server";
import { SettingsPageTemplate } from "../../../framework/page-templates";

export default function SettingsSample() {
  return (
    <SettingsPageTemplate header={<ViewHeader title="产品设置" />}>
      <Stack gap="md">
        <SectionHeader title="产品信息" />
        <DetailList labelWidth="compact">
          <DetailRow label="产品名称">{BRAND.displayName}</DetailRow>
          <DetailRow label="产品代码">{BRAND.productCode}</DetailRow>
          <DetailRow label="默认语言">{BRAND.defaultLocale}</DetailRow>
        </DetailList>
      </Stack>
      <Stack gap="md">
        <SectionHeader title="个人显示" />
        <p>在账号菜单中设置主题、密度、字号和内容宽度。</p>
      </Stack>
    </SettingsPageTemplate>
  );
}
