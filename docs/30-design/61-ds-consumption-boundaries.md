# DS消费与自定义边界审计

日期：2026-11-30。范围：当前vxtpl工作区，包含既有未提交改动。依赖DS17.0.0 / UI14.0.0 / tokens6.0.0。本文是事实审计与处置建议；不把未完成候选列为已修复，也不新增第二套平台标准。

## 统计口径

运行`node scripts/design/inventory.cjs`，明细生成至output/ds-usage-inventory.json。当前78份TSX、15份CSS、约3100行CSS、27处原生button/input/select/textarea/table。DS入口共62个JSX本地名称、290处出现；其中包含AppTheme、ViewHeader适配及别名，因此不能称为62个原生DS组件或计算纯DS覆盖率。循环/条件下的实际实例数不同。

55号文档的76份TSX/14份CSS/285次引用等数字是旧快照；本轮数量以生成清单为准。字体token合规不代表颜色、结构、交互或尺寸全部原样DS。

## 四类边界

| 类别 | 判据 | 当前实例 | 结论 |
| --- | --- | --- | --- |
| A DS原生能力 | 从发布包导入，通用结构/排版/状态由DS负责；业务仅传数据、路由与事件 | Button、Input、NativeSelect、Textarea、Checkbox、StatusBadge；DropdownMenu、Select、Popover等原语 | 能确认组件来源，仍需审查最终CSS；不能按组件名判整页合规 |
| B DS业务组合 | 用DS构件拼业务结构，外层布局和数据归产品 | ManagementNavigation、SessionScope/SessionAccount、ProductLauncher、CollectionCardFooter、管理DataTable | 合理存在；必须标明哪些几何/表面仍由产品控制 |
| C 产品自有组件 | 发布DS没有直接对应整件，或已有明确产品/场景契约 | ProductContent、WorkspaceRegionsFrame、RecentWorkCard/WatchCard、EntryCard/RecoveryDialog、Canvas和游戏 | 保留业务语义与布局；普通交互优先DS，不自动将整件上推DS |
| D DS覆盖/桥接 | CSS命中DS根节点/子节点或改变通用表面、字号、尺寸、状态 | Header特殊入口32px、品牌18px、Scope触发器、Launcher表面、ViewHeader分隔、管理表首列、全局a[data-slot=button] | 逐项登记依据和退出条件；不是有token就天然安全 |

## 按页面和模块判定

| 模块/预览 | DS负责 | 产品负责/覆盖 | 判定 |
| --- | --- | --- | --- |
| 配置导航、运营导航：/system/frameworks/operations | ShellSidebarFrame/Nav的分组、菜单、收放与排版 | ManagementNavigation路由、语言、权限数据和外层滚动 | 最接近标准DS组合；保持现有禁止侧栏覆盖守卫 |
| Header组织/用户面板：/home | ShellPanelHeader/Row/Section、ShellUserMenu/PreferencePanel | 全称/简称、fallback、目的地；面板宽度与可用空间 | 内容与状态由产品适配，面板通用视觉由DS；不能随意增加内部CSS |
| Header G1-G9 | ShellBrand/IconButton/ScopeButton/SearchBox/UserMenu等局部 | G分组、断点、32px特殊入口、品牌字标 | 产品外壳配方，不是DS现成Header；18px双色无点仍为本地试看 |
| Launcher | Popover、ShellPanelContent/Section/Row | 网格、渐变、padding、面板宽度和焦点初始位置 | 已确认产品组合；不能把渐变表面写成DS默认行为 |
| 首页、我的工作、资源卡片 | Icon、StatusBadge、底部Button/DropdownMenu | 原生article、信息分组、进度、颜色/表面、24/24/16配方 | 自组业务卡片，不是DS Card；共享content-cards.css，不再逐页复制 |
| 平台接入诊断、运营指标 | Card/Header/Title/Content、Button等 | 业务标题角色、网格和operations-data间距 | 消费DS Card但有业务className与工具类；不能列为零定制Card |
| 门禁/恢复/员工门禁 | DS字体/色彩token，局部身份组件 | EntryCard原生动作、400px宽度、插图和身份/操作结构，原生dialog | 已有规范例外可保留；原生动作不能冒充DS Button；48px目标需独立验收 |
| 对话与侧边助手 | Button/Textarea/Select等 | 气泡、日志、历史记录、Composer布局；助手会话菜单为自建 | 对话布局保留；菜单及通用空状态应优先复用DS |
| 画布与Emberstorm | 普通工具控件、排版token | 画布坐标、场景渲染、游戏皮肤/动画 | 场景例外合理；Header/信息/错误面板继续按普通UI审查 |

## 全部15份CSS的归属

行数包含注释/空行，不作为质量指标。

| CSS（相对app/） | 行数 | 归属及处置 |
| --- | ---: | --- |
| play/deck/deck.css | 964 | 游戏场景皮肤，可保留；普通UI不能借场景名豁免 |
| framework/product-framework.css | 462 | 产品壳/内容/身份适配；DS内部选择器重点控量 |
| chat/chat-workspace.css | 442 | 智能体/聊天业务布局；检查消息与通用操作边界 |
| globals.css | 305 | 全局重置、旧配色与兼容桥；优先收敛 |
| framework/workspace-home.css | 193 | Hero和业务卡片配方，可保留，避免再次复制卡片间距 |
| framework/workspace-regions.css | 157 | 独立滚动、区域断点与原生dialog抽屉；有通用表单局部样式需迁移 |
| access/gate.css | 148 | 已有门禁契约，具名例外；原生动作需单独覆盖状态验证 |
| (product)/platform-check/platform-check.css | 136 | 诊断业务布局、状态呈现；通用控件由DS负责 |
| framework/canvas-workspace.css | 78 | 场景背景可保留；Header/面板硬编码颜色需要拆出例外范围 |
| framework/management-table.css | 54 | 序号/选择列与表格边界适配；优先核对DS原生列能力 |
| system/frameworks/resources/resources.css | 43 | 资源业务卡片，消费共享配方 |
| chat/assistant-panel.css | 38 | 助手布局保留，原生会话菜单候选迁移DS |
| framework/content-cards.css | 30 | 已确认共享24/24/16布局与文字角色 |
| framework/product-launcher.css | 30 | 已确认Launcher网格/渐变配方 |
| system/frameworks/operations/operations.css | 20 | 运营布局；operations-empty仍为自建空状态 |

## 当前优先处置项

| 优先级 | 事实与风险 | 建议及边界 |
| --- | --- | --- |
| P1 | 预览页面13处原生表单：agent/live 1 select；agent 2 select+1 input；agent/workspace 3 select+1 input；business 2 select+1 textarea；gate 2 select。gate另有2个原生切换按钮 | 用NativeSelect/Input/Textarea/Button；预览会被复制，没有充分理由维护另一套通用控件 |
| P1 | assistant-panel自建会话菜单与原生列表按钮；已有Escape和初始焦点逻辑，不代表拥有DS菜单完整键盘行为 | 将动作菜单与会话选择按语义接入DropdownMenu/Popover/Command等DS能力；业务数据与会话逻辑保留 |
| P1 | globals.css定义22个旧本地颜色/阴影变量，其中9个在应用TS/TSX/CSS的var引用为0；仍使用的变量与DS颜色平行 | 删除前先排除动态/外部引用；有用的按语义映射DS，不能仅因前缀合法保留第二套配色 |
| P1 | 未分层全局a规则与a[data-slot=button]的revert-layer补丁共存 | 先最小复现与主题/variant回归，再将原生fallback归base层；不要叠更强选择器修补 |
| P1 | canvas-workspace.css硬编码深色Header、信息/状态面板及工具hover | 场景背景例外保留；普通chrome映射DS语义，验证portal与页面主题一致；不能整页豁免 |
| P2 | management-table首列th/td覆盖宽度、padding和对齐 | 核对DataTable公开列配置，优先使用原生配置；必要适配仅限具名序号/选择列 |
| P2 | InlinePerson原生span/img头像、RegionDrawer原生dialog、operations-empty自建空状态 | 分别对照DS Avatar、Drawer/Dialog、EmptyState，避免强制替换破坏行内布局/区域状态；确需自有则登记验收 |
| P2 | ds.tsx包含旧版本缺陷说明及ViewHeader附加分隔线 | DS17下做独立RSC最小复现后再判断桥接是否仍必要，当前不能仅凭旧注释判DS故障 |

其余原生控件：游戏9处button为场景例外；EntryCard 1处button为既有门禁例外；权益说明1处语义table允许保留。以上与助手1处button、预览15处交互合计27处。不要机械把所有原生HTML认定违规。

## 控制办法与验收边界

已有强制规则继续适用：平台060/061、产品50/51，DS字体token、标准导航/账号面板、默认控件档位、标题不下划线及浏览器证据。现有检查已经覆盖其中一部分，不表示以下治理建议已全部自动阻断。

建议下一步将自定义分为“业务布局”“场景视觉”“具名DS适配”“待迁移通用控件”登记；每项记录源码、影响页面、依据、DS替代项、允许属性/选择器、状态矩阵和退出条件。禁止仅写“此处特殊”作为永久豁免；使用token只证明取值来源，不证明组件正确。

建议新增CSS文件/DS内部选择器/全局原生控件覆盖必须进入差异审查；字体/颜色/空间各按自己的语义判断，不把全部几何数值机械替成token。真正可多产品复用且有验证价值的缺口才提交design；产品业务组合继续归vxtpl。

本文不修改运行样式；本轮重新运行check:design及check:design:evidence。通过只说明已有契约未退化，不会掩盖本表尚未实现的菜单、预览控件及配色收敛。机器库存仅用于发现和定位，不能替代浏览器检查。
