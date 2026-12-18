# 登录后产品 Launcher

2026-11-28。依据平台 `060-design-system.md` 第 14 节，DS 模式文档第 11 节。
参考 CoSpace 实际截图及 `apps/workbench/src/layout/product-launcher.tsx`。

## 1. 外壳位置与结构

Launcher 是登录后 Header 最左侧的九点 app-grid 入口，排在品牌、组织/空间之前。
首页、业务、管理和画布共用 `ProductHeaderFrame` 注入；公开页与门禁不显示。
画布专注模式随 Header 隐藏，恢复 Header 后重新出现。
窄屏保留 Launcher，原有汉堡导航已移除；桌面横向快捷导航仍可保留。

弹层顶部为快捷入口，下方为分组标题和功能行。行可含图标、名称、说明、当前项和进入箭头。
箭头表示导航至功能，不代表子菜单。业务词汇与目录由产品提供，模板不复制 CoSpace 场景领域。
桌面宽度使用 DS page-md 768px，三列；窄屏单列，顶部快捷入口两列，可视区限高并内部滚动。
按钮外框 32×32px，内部九点图标 24×24px；DS16的control-md为32px，内部图标icon-lg为24px。Figma既有档位须按实际尺寸核对，版本档名差异不改变32/24尺寸要求。
面板采用 CoSpace 同款 135deg 轻品牌渐变：DS primary 以 12% / 4% / 0% 混入 popover，停止点 0% / 48% / 100%。深浅色随语义变量切换，保留 DS 边框和行反馈。
Figma 渐变 stop 绑定颜色会覆盖透明度，采用对应模式语义颜色计算的实色渐变；深色 QA 实例单独计算。DS token 变化后须重新同步此渐变，代码端仍实时消费 CSS 变量。

## 2. 实现边界

- `product-launcher-model.ts`：目录类型、Vxtpl 中英文目录、唯一路径最长匹配。
- `product-launcher.tsx`：LauncherContents 可注入目录；ProductLauncher 负责路由、语言、弹层与焦点。
- `product-launcher.css`：仅面板宽度、分栏、间距、限高及滚动的组合布局。
- DS：复用 Popover、ShellIconButton、ShellPanelContent、ShellPanelSection、ShellPanelRow。

现有 DS ShellLauncher 是平面选择列表，其 items/onSelect API 不含分组与真实链接，
因此复用 DS 原语组装当前目录，不修改已有 ShellLauncher API 或升级整个依赖。
`ShellPanelRow` 未透传 aria-current，模板使用注入的 Link 适配器标记唯一当前页。
链接保留浏览器默认跳转、新标签和修饰键行为；点击关闭弹层，路径变化也清理打开状态。
键盘打开聚焦当前项或首项；Esc、外部点击和焦点返回由 Radix Popover 负责。

默认产品目录不含 `/system/frameworks`：这些路由在已部署环境会返回 404。
开发模式显式加入页面框架与资料样例。产品复制模板时替换 `getProductLauncher` 内容，
有权限条件的功能由适配器基于已验证身份过滤或提供 disabled 原因，路由继续独立鉴权。
不自动复制当前页面查询参数、资源记录或草稿到另一个模块。

## 3. Figma 对照

文件：[Vxtpl Product Template](https://www.figma.com/design/2dlR42seWXdkTOrbqOJqNj?node-id=38-387)。

| 对象 | 节点 |
| --- | --- |
| 共享 Header 最左入口 | 33:498，主 Header 13:79 |
| 画布 Header 入口 | 42:3597 |
| 分组面板组件集 | 38:387 |
| desktop / mobile 主组件 | 38:347 / 38:348 |
| 业务页关闭 / 打开原型 | 42:2714 / 42:3011 |
| 深色主题检查 | 43:410 |

原有首页、业务、管理实例从共享 Header 继承入口；画布专用 Header 单独补齐。
面板使用原生 Auto Layout 和 DS ShellPanelRow 实例，快捷区虚线分隔，当前项绑定 primary-muted。
导入图标均由已安装 DS Icon 输出原始 SVG，含九点 app-grid，未手绘替代。
已发现并在模板实例内修复：隐藏 Value 后仍保留 readout 宽度、子层白底遮盖 active 底色，以及移动换轴后宽高填充方向错误。
尚未将这些修正覆盖到整个已发布 DS Library；本轮未发版。

## 4. 验证证据

4 项目录测试通过：路径段最长匹配、disabled、语言身份一致、默认目录不含开发路由。
TypeScript 检查通过。与智能体模型/回执/键盘测试合跑共 23 项。

浏览器实际检查：

- 业务页 Launcher 位于品牌之前；打开自动聚焦当前业务行；Esc 关闭并返回按钮。
- 点击资料入口后跳转且弹层关闭，重新打开选中资料入口。
- 360×800 面板 312px 宽，无横向溢出；当前页 aria-current 在面板内唯一。
- 360×480 面板限制为 416px 高，内容 611px，内部 overflow-y:auto。
- 1440px 桌面面板 768px 宽，深浅主题截图检查。
- 画布 Header 存在唯一入口、选中画布；专注模式下入口随 Header 隐藏。

本地截图位于 `output/playwright/launcher-*.png`；Figma 组件与原型已截图检查。
本轮不改变服务权限和登录链路，未发布或部署。完整框架其余交付仍按 `40-agent-framework.md` 跟进。

## 登录后 Header 强制契约（2026-11-29）

这是用户明确确认的完整Header分组，覆盖首页工作区、业务、管理、助手和可见的画布Header。旧稿将右侧工具单独编号G1–G4的描述已废止，不能继续作为实现依据。

| 组 | 内容 | 组内间距 |
| --- | --- | --- |
| G1 | Launcher，外32px、图标24px | 8px |
| G2 | Logo + Name + Tier | 8px |
| G3 | 竖分隔线 `|` | 单一元素 |
| G4 | Tenant button（租户/工作空间按钮） | 8px |
| G5 | Menu（产品菜单） | 8px |
| G6 | Search box（搜索框） | 8px |
| G7 | AI button（助手入口） | 8px |
| G8 | Action button group（操作按钮组） | **4px** |
| G9 | Avatar（头像/账号菜单） | 8px |

**组间严格16px；普通组内部8px；G8内部4px。** 导航不得再叠加24px起始padding或每项8px左右padding来改变组间距。柔性剩余空间可以用于菜单与工具之间的伸展，不改变相邻固定组的间距定义。

**这些业务页面均是登录后的页面。Header永远没有登录按钮或登录链接。** 登录、重新登录和会话恢复均由门禁页面或门禁恢复层负责；不能因为身份读取暂未完成、失败或无会话，就在Header插入登录。
开发框架预览用隔离的展示身份显示租户和头像，该身份不发送令牌、不授予API权限，也不能用于生产鉴权。
窄屏按优先级收起文字/菜单，搜索可用图标展开；必要时换行，不把16/8/4px压小。公开页/门禁采用公开Header变体，也不得在Header增加登录入口，登录动作位于正文门禁。

实现：`product-chrome.tsx`、`canvas-workspace.tsx`、`session-control.tsx`；模板Header以`data-header-group="1"`至`"9"`标识。设计主组件：Figma `2dlR42seWXdkTOrbqOJqNj` / `13:79`。机器契约见`48-product-header.contract.json`（模板仓路径为`docs/30-design/`）。
