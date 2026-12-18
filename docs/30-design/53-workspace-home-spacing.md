# 首页Hero与信息板块留白

2026-11-30，按owner要求加高首页Hero、拉开信息间隔。本条只适用于workspace-overview，不改变产品G1-G9 Header、门禁或DS组件内部尺寸。

桌面Hero最小360px，上下2 × space-xl（64px）；三个信息组（品牌小标题、主标题与说明组、操作行）gap=space-3xl（48px）；标题与说明组内gap=space-md（16px），操作行margin/padding=0，两操作间gap=space-md。Hero允许随长标题增长，不使用固定高度裁切。概览区上下space-xl（32px）；最近工作和关注板块之前space-3xl（48px）。

640px及以下：Hero最小320px，上下space-2xl（40px），三个信息组间space-xl（32px），板块间32px。保留两个操作按钮、原DS按钮尺寸及80px底部安全留白。右侧装饰保持背景层，不改变信息顺序。

2026-11-30同级标题/内容状态修正：三个首页板块统一DS SectionHeader level=2、divider=false，删除h2局部字号覆盖。最近工作有记录时保留排序说明，无记录/受限/失败/未登录用DS EmptyState，区分实际原因，失败提供重试；不得按空数据推断已授权或提供虚假解锁操作。


DS16控件迁移（2026-11-30，依据平台060与DS包内02/03规范）：首页两个主次操作均使用Button size=xl（48px），不以大小区分主次。删除Hero链接的block-size/min-block-size/padding/font覆盖，由DS统一处理字体偏好和内边距。密度只调布局疏密；字号偏好独立。浏览器必须核验三密度×三字号下高度48px、默认文字16px且随偏好为14/16/16px（DS17正文族边界），窄屏允许换行但不能裁切或横向溢出。

尺寸范围澄清（owner，2026-11-30）：xl仅适用于Hero主次操作；“全部工作”与内容区空状态重试/登录使用default32。对应DS069只检查Hero内部，非Hero动作由DS071约束，不能扩大Hero例外到整页。

本次owner明确要求标题与说明为同组，操作容器不叠加留白；依据平台060的Hero分组条款。按钮内部padding仍由DS xl管理，不能把布局留白调整变成按钮外观覆盖。

Owner后续调整：品牌提示文字20px、星芒图标20px；三组默认桌面48px/窄屏32px，标题说明16px。上述均复用现有DS文字/空间刻度，随密度改变布局留白；按钮尺寸与内部padding继续由DS负责。

全字体token迁移：Hero标题采用DS display-sm，窄屏display-xs；说明完整采用body-large，默认16px，小/默认/大14/16/16。删除流式clamp、650字重、1.15/1.65行高和本地字距，采用各角色DS token；品牌仍保留owner指定DS原子20px。
