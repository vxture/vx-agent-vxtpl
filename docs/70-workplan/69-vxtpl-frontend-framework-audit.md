# vxtpl 前端页面与 Framework、DS 使用审计

## vxtpl 采用 FW 页面配方

生产基线为 `v0.4.16`。候选基于 PR #123 与生产主干组合，保留挑战页 HOME 与窄屏 Header 修正，继续直接消费已发布的 FW App／AI RC。页面优先采用 FW 公共配方，产品提供业务数据、动作和授权。

| FW 页面能力 | vxtpl 接线与待验项 |
| --- | --- |
| 公共入口、双端门禁 | `/`、`/gate`、`/operations` 复用 FW 入口或门禁。生产员工会话待 Beta 实测。 |
| 首页、列表、详情 | `/home`、`/home/work`、`/home/work/[id]` 直接采用 FW 外壳与正文模板。本地以新挑战记录串联三页，验证 Launcher、账号偏好及同一宽度档跨页保留。 |
| 带导航、无导航限宽、无导航全宽 | 开发目录中的业务工作区、产品设置、地图画布分别采用 `workspace`、`page`、`full`。设置样例由 FW SettingsPageTemplate 承载，个人显示仍由账号菜单控制。 |
| 表单、结果、帮助 | 开发业务工作区使用 FW FormPageTemplate。404 和运行错误使用 FW ResultPageTemplate，保留返回与重试。客户 `/help` 使用 FW ProductHelpPage，帮助内容与现有入口对应。 |
| 助手与接入 | `/chat`、`/assistant`、`/operations/integration` 已装配 FW 容器。客户接入演示继续使用实际客户预检和回执，员工执行页及其授权后的数据待验。 |
| 客户补齐 | 最近活动使用 FW 活动页，读取当前工作空间的实际挑战记录。空间设置使用 FW 设置页，诊断状态和权益规则分别采用仪表板与列表配方。 |
| 运营专页 | 独立导航包含概览、产品能力、内容、权限、四类设置、运行状态、审计和平台接入。概览和运行状态使用 FW 专页，运行依赖读取现有运营预检。成员表读取经过 FW 员工门禁和成员授权的目录。配置、内容、角色变更、运行事件和审计查询保留为规划。 |
| 验证执行 | 运营验证复用 FW 进展栏、验收标准和结论。已支持的 C3、Atlas、Runos 调用通过独立客户门禁进入对应动作，未接执行接口的项目显示规划中。 |

本地使用开发工作空间及仅供 FW Header 显示的账号。验证了 390px 下最近活动、空间设置和员工门禁，无文档横向溢出。未配置 Workforce 时，运营页面显示独立 ADMIN 门禁，接入 API 返回 503。员工登录后数据和运营执行回执仍待真实环境复验。GitHub 当前只有 production 环境，Beta 尚未部署。生产构建要求已发布的 FW 稳定包。

## 口径与结论

审计以正式站 `/api/health` 返回的 `v0.4.15` 为基线，生产标签和主干指向同一提交 `e866db0`。开发候选另按草稿 PR #123 的 `b955091` 核对。组件匹配以 FW `aa9f5c5` 的公开导出和已发布 DS `18.0.0` 的包声明为准，逐页跟踪页面、父布局及本地包装组件。生产 HTTP 抽查确认公开入口可访问、匿名请求进入门禁。页面装配审计取自固定提交的源码，登录后样式和交互仍需在实际切换时复验。

| 范围 | `page.tsx` | 生产部署范围内的渲染页面 | 兼容跳转 | 开发样例 |
| --- | ---: | ---: | ---: | ---: |
| 现网 `v0.4.15` | 16 | 10 | 1 | 5 个页面文件、6 个有效样例地址 |
| 候选 PR #123 | 19 | 13 个拟上线页面 | 1 | 5 个页面文件、6 个有效样例地址 |

一条动态详情算一种页面。样例 `/system/frameworks/management/[mode]` 只有 `select` 和 `bulk` 两个有效值。另核对 `error.tsx`、`not-found.tsx` 两个系统状态，以及四个 `layout.tsx`，它们不计入页面数量。路由处理器也不计入页面，包括生产已有的 `/operations/auth/*` 和 `/api/operations/*`。

**现网 0 页挂载 FW 包。** 生产锁文件是 `@vxture/design-system` `5.0.0`，应用运行源码及启动入口没有 FW 包导入。`app/framework/` 是 vxtpl 自己的代码。DS 已用于标题、按钮、卡片、菜单、表格等，普通页面的 Header、内容宽度、导航，以及对话宽度和停靠面板则仍主要由产品编排。

候选安装了四个 FW App／AI 包，均为 `1.0.0-rc.0`，DS 为 `18.0.0-rc.0`。它直接复用入口、门禁、工作首页、运营诊断和助手容器，并在持久助手路径使用 `AiPanel`。候选全应用也没有 `ProductShellPage` 或 `ProductShell` 的实际挂载，应用 Header 仍从本地 `ProductHeaderFrame` 渲染。接入 FW 子组件与采用完整壳层是两个独立的检查项。

[生产健康](https://vxtpl.ruyin.work/api/health) · [生产锁文件](https://github.com/vxture/vx-agent-vxtpl/blob/e866db0d4f24dca2afb671c2bd65f2e6db8d4be7/pnpm-lock.yaml) · [开发候选 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123) · [FW 页面导出](https://github.com/VXTURESTUDIO/vxture-framework/blob/aa9f5c56606fc5154f75061ccfd494191888e2c7/packages/framework/src/pages/react.ts) · [FW 外壳](https://github.com/VXTURESTUDIO/vxture-framework/blob/aa9f5c56606fc5154f75061ccfd494191888e2c7/packages/framework/src/shell/react.tsx)

## 现网产品页面逐项审计

下表的 FW、DS 组件是可核对的替换入口。接入时还需匹配产品数据、会话与交互，并执行实际路由验收。

| 页面 | 现网装配 | 处理意见与可保留的产品代码 |
| --- | --- | --- |
| `/` 公开入口 | 本地 `EntryShell`、`ProductGate`、入口 CSS，搭配 DS 品牌、语言和页脚组件 | 用 FW `PublicEntryPage`，候选已接。品牌素材、首页模式、目的地保留为产品配置。 |
| `/gate` 客户门禁 | 本地 `ProductGate`、门禁状态版式与 `EntryShell`，搭配部分 DS 控件 | 用 FW `GatePage`，候选已接。Accounts 回跳、错误映射和服务端准入由产品适配，页面版式交给 FW。 |
| `/home` 工作首页 | 本地 `ProductHeader`、`ProductContent`、Hero、最近工作网格和卡片，使用 DS `Button`、`SectionHeader` | 用 FW `WorkspaceHomePage`。候选已切换正文，Header 仍用本地壳。首页无侧导航，统计、最近工作及快捷入口按现有 FW 区块组装。保留挑战摘要数据和深链。 |
| `/home/work` 全部工作 | DS `ViewHeader`、`Button`，本地卡片、网格、分页 | 用 FW `ListPageTemplate` 的内容槽，配 DS `WorkCard`、`Pagination`、`EmptyState`。保留工作范围、游标规则、挑战阶段数据。候选仍使用原本地卡片。 |
| `/home/work/[id]` 工作详情 | DS `ViewHeader`、`Button`，本地详情容器及 `RecentWorkCard` | 用 FW `DetailPageTemplate` 配 DS 信息展示与状态。保留访问复核、记录 ID、成绩和游戏专用结果。候选仍用本地详情主体。 |
| `/play` Emberstorm | 本地全屏 Deck、游戏画布、趋势图、记录、排行榜、账号菜单和两侧面板 | Canvas 引擎、键控、计时和竞技 HUD 有明确业务理由，可以保留。账号菜单、显示控制和侧栏的键盘与收展交互应优先复用 FW／DS。先验证 `full`／`focus` 布局能承载游戏的焦点、占屏和安全区域，再决定是否保留特殊壳。 |
| `/chat` 对话工作台 | DS 输入和标题等控件，本地 `WorkspaceRegions`、`AssistantPanel`、`ChatVerification`、对话主体与 CSS | FW `AuxiliaryHost` 和 `AiPanel` 已覆盖通用停靠与助手。候选已挂载它们，但主对话、技能样例和回执展示仍有产品实现，另保留旧侧栏分支。优先收敛重复的面板、历史、组合输入及焦点逻辑。产品保留聊天请求、模型和技能映射、回执业务字段。 |
| `/platform-check` 客户接入演示 | DS `ViewHeader`、`SectionHeader`、`Card`、`StatusBadge`、`NativeSelect`，分组、行动状态和收据布局由本地实现 | 此页已有较高 DS 覆盖。FW 有诊断和 `CapabilityVerificationWorkspace`，现有运营诊断与客户演示的授权边界不同。先试配既有验证组件的内容槽，再决定保留哪些卡片布局。客户授权、样本、幂等和 C3 回执均保留。候选仍是本地实现。 |
| `/status` 运行诊断 | DS `Banner`、`Grid`、`Card`、`StatusBadge`，本地字段行、九通道探测和宽度控制 | 优先试配 FW `DashboardTemplate`，字段布局使用 DS `DetailList`。`ProductRuntimePage` 需要运行快照适配，复用整页前核对权限和契约。探测目标与证据语义由产品提供。 |
| `/entitlement-matrix` 权益规则矩阵 | DS `Section`、`Stack`、`StatusBadge`，手写 `<table>`、分组表头和 CSS | 用 DS `DataTable` 配套餐分组区块。若必须使用跨列分组表头且现有表组件无法保留语义，保留最小原生表格，复用 DS 的间距、状态和排版。套餐规则仍由产品提供。 |
| `/challenge` 兼容入口 | Next `redirect` 到 `/play`，保留查询参数 | 保留路由跳转。无页面视图需要迁移。 |

[生产 App 路由源码](https://github.com/vxture/vx-agent-vxtpl/tree/e866db0d4f24dca2afb671c2bd65f2e6db8d4be7/portals/app/app) · [生产本地外壳源码](https://github.com/vxture/vx-agent-vxtpl/tree/e866db0d4f24dca2afb671c2bd65f2e6db8d4be7/portals/app/app/framework)

## 开发样例与系统状态

五个样例文件均位于 `/system/frameworks` 下。父 `layout.tsx` 在部署环境执行 `notFound()`，匿名访问可能先被中间件带到门禁。开发样例应示范项目实际消费的标准，不能用目录命名推断它已采用 FW。

| 页面 | 现网提交内的实现 | 应用顺序 |
| --- | --- | --- |
| `/system/frameworks` | 本地 Header 和手写目录列表 | 使用 FW 产品目录及壳层，沿用样例定义数据。 |
| `/system/frameworks/business` | `WorkspaceRegions` 自管两侧面板、断点和抽屉。生产提交的样例另有页内宽度切换，候选已移除该控件 | 使用 FW 三栏壳与检查侧栏，窄屏交互复用既有停靠或 DS `Dialog`，宽度由用户面板提供。只保留示例正文和草稿。 |
| `/system/frameworks/canvas` | `CanvasWorkspace` 自行管理暗色 Header、全宽舞台、聚焦和恢复，使用 DS 的品牌与按钮 | 用 FW `full`／`focus` 壳承接通用控制，保留地图示意和实际需要的舞台内容。 |
| `/system/frameworks/management` | DS `ShellSidebarFrame`、`ShellSidebarNav`、`DataTable`，本地 Header、侧栏编排、面包屑和详情 | 保留 DS 表格，使用 FW 带导航壳及列表模板，按 DS `Breadcrumb`、`DetailList` 或适合的详情组件整理。 |
| `/system/frameworks/management/[mode]` | 共享 `ManagementSample`。`select`、`bulk` 都使用 DS `DataTable`，额外手写表头和行内勾选列 | 先用稳定 DS `DataTable` 的 `selectedKeys`、`onSelectionChange` 复现单选和批选。只有明确的序号合并或选择语义无法表达时，保留相应列适配。 |
| 系统错误和 404 | `error.tsx`、`not-found.tsx` 用本地正文加 DS `Button` | 保留 Next 的路由挂载点、重试和返回处理，状态内容用 FW `ResultPageTemplate` 或 DS `EmptyState`。 |

[开发样例入口与布局](https://github.com/vxture/vx-agent-vxtpl/tree/e866db0d4f24dca2afb671c2bd65f2e6db8d4be7/portals/app/app/system/frameworks)

## 候选独有的三个页面

| 页面 | 候选现状 | 剩余检查 |
| --- | --- | --- |
| `/assistant` | 路由文件返回空内容，由客户父布局和 `AssistantFrame` 提供协作空间。挂载 FW `AuxiliaryHost`，持久模式用 FW `AiPanel` | 正文成果由产品提供；Header 及旧侧栏分支仍需收敛。验证开启关闭、宽窄、确认模式、附件、状态和返回业务。 |
| `/operations` | FW `GatePage` 的员工门禁，登录后用本地 Header、内容包装和 DS 运营卡片 | 登录后改用 `ProductShellPage` 运营配方、共享 Chrome 和 `OperationsOverviewPage` 的适用部分。保留员工授权、ADMIN 标识与运营数据。 |
| `/operations/integration` | FW `OperationsDiagnosticsPage`，可见页面通过产品适配器读取运营接入，外层仍为本地运营壳 | 保留诊断组件，迁移外壳，逐项确认平台证据、失败态、计划中状态和客户侧验收跳转。 |

[候选运营页](https://github.com/vxture/vx-agent-vxtpl/tree/b95509163a125ebe6bd995a06af9cc349e9f184f/portals/app/app/operations) · [候选助手装配](https://github.com/vxture/vx-agent-vxtpl/blob/b95509163a125ebe6bd995a06af9cc349e9f184f/portals/app/app/chat/assistant-frame.tsx)

## 实施顺序

1. 先迁移共享壳层。统一公开入口、客户和运营 Header、用户面板及四项全局偏好。内容宽度统一走 FW 的 DS `ContentWidthProvider`／`ContentWidthContainer`，检查三档、页面留白、移动端和侧栏展开后的宽度。产品仍提供路由目录、品牌、身份与动作。
2. 再迁移已经可用的工作链路。使用 FW 首页和列表／详情模板、DS `WorkCard`，逐条对照生产登录、挑战、最近工作、记录详情。游戏主体作为业务插槽，通用外壳替换前验证键盘、全屏和记录行为。
3. 集中迁移助手与诊断。对话主区、侧栏及协作页共用通用助手结构，维持真实任务、历史、上传和回执。按客户／运营权限分别接入诊断组件，再改开发样例。以真实稳定依赖和各路由的浏览器结果作为验收证据。

保留自定义前要有具体依据，包括试过的公开组件及其缺少的插槽或行为。多个页面的通用需求优先补入对应 FW 或 DS。只在特定业务场景出现、公共组件无法承载且不值得下沉的部分，保留最小产品实现。本次只记录审计，页面代码与生产部署均未修改。

## R1、R2 候选实施

| 批次 | 已落地 | 后续验收 |
| --- | --- | --- |
| R1 外壳与门禁 | 产品公共入口和门禁使用 FW。客户应用与获准的运营应用共用 `ProductShellPage`、DS 用户面板和内容容器。两侧的导航目录、会话、登录及 POST 退出按平面接线。普通页面跟随个人偏好，首页无业务侧栏，全部工作和记录详情带侧栏，协作空间和对话工作台使用全宽画布。 | 使用正式 FW 包重新验证。使用真实 Accounts 与 Workforce 会话复验回跳、账号动作和运营准入。 |
| R2 工作链路 | 首页使用 FW `WorkspaceHomePage`，全部工作和详情使用 FW 列表、详情模板与 DS `WorkCard`。三个页面共用记录映射，保留服务端范围与记录复核，列表使用 DS 原生链接分页。 | 正式候选登录后重跑挑战、列表、详情刷新及跨工作空间隔离。 |
| R3 助手 | `/chat`、侧栏和 `/assistant` 共用 FW `AiPanel`、会话、历史及状态。主画布使用 `AiWorkspace`。原协议验收保留在 `/chat/verification`。 | 随稳定依赖切换，用真实 Accounts 工作空间复验 Atlas／Runos 回执及授权变化。 |
| R4 诊断与配置 | 运营接入已使用 FW 诊断页面，客户演示与诊断已共用应用外壳。 | 核对客户接入、状态、权益及运营配置适用的 FW／DS 正文模板，继续验证真实平台链路。 |
| R5 样例与发布验收 | 保留开发样例作为迁移对照。 | 收敛开发样例及系统状态。核对稳定依赖、CI 和生产链路。 |

### 本地验收

- 已发布 RC 包按锁文件安装通过，类型检查和 260 项应用测试通过。Windows 原生 standalone 打包在创建符号链接时返回 EPERM，按仓库 Dockerfile 在 Linux 容器构建并运行成功。
- 默认首页外框 1536px、正文 1440px、两侧各 48px，底部安全区 80px。个人面板实测窄档 1200px、宽档 1920px，宽档切换到带侧栏的列表后保留。协作空间外壳铺满 2400px 测试视口，左右区域使用 FW 画布。
- 手机宽度 320px、390px 和 768px 下账号入口处于 Header 可见区域。390px 下实测范围、搜索、用户面板可打开，助手抽屉可通过 Escape 关闭。账号和范围外观由本地显示会话样本验证。
- 以本地 Pro 开发配置在浏览器实际运行 Emberstorm 5.38 秒。首页、列表和刷新后的详情对应同一记录 ID。已验证第二页、向前翻页入口和无授权时的运营门禁。正式登录和已授权运营页面仍待上线前复验。

保留 Emberstorm 的全屏 HUD、画布、键控与计时。FW 全宽配方已在业务路由验证，但竞技页的控件、焦点、边缘折叠和得分流程需要一次单独的等价迁移验证。当前 FW 固定了徽章色并缺少范围、搜索的紧凑入口配置，vxtpl 用 DS 现有告警颜色保留 ADMIN 橙色，并在窄屏收紧 FW 原组件。产品样式只调整这些组件的呈现，后续在 FW 提供相应配置时可删除。

当前产品候选依赖 FW `1.0.0-rc.0` 与 DS `18.0.0-rc.0`。FW 的稳定包发布、vxtpl 全组稳定依赖校验和生产环境原生审批仍是正式切换前的外部条件。

## R3 助手与回执候选

- 对话工作台、协作空间和助手侧栏共用一套输入、确认、技能、附件与历史。打开、收起或切换视图保留任务和草稿。画布展示当前进展、结果和已取得的回执。
- 产品调用验收继续提供 Atlas 路由／直调选择、Runos 样例、逐轮服务回执和原有本地历史。旧版离线助手记录可在调用验收中展开查看。
- 浏览器使用本地 Pro 配置和模拟 Atlas，验证真实文本上传、明确确认、对话直发、技能拒绝、历史搜索、桌面停靠宽窄和手机视图切换。输入区保留规划中的语音入口。独立 PostgreSQL 使用现有编号 DDL 和应用服务角色，重启应用容器后恢复同一任务和附件。
- 本地无数据库的开发会话使用同一任务接口和进程内存。部署环境使用 PostgreSQL，应用重启后仍可读取结果。生产验收仍需要稳定包和真实服务回执。

## 模板 CSS 清理

全局控件和元素规则来自初次 DS 迁移保留的旧样式。它们在 CSS 层外覆盖 DS 的基础层和组件工具类。旧检查只能发现同名自定义属性，标题下划线和确认模式字号均绕过了检查。根样式现在仅保留 Tailwind 配置、DS 基础样式及唯一品牌入口，现有 DS 检查会阻止产品规则重新加入根样式。

| 样式范围 | 清理结果与保留原因 |
| --- | --- |
| 根样式 | 消除旧浅深色调色板、正文和标题排版、元素重置、选中和焦点覆盖、链接兜底、重复标题分隔线及无调用布局。浏览器或 DS 负责对应基线。 |
| 状态与权益矩阵 | 字段用 DS `DetailList`，矩阵用 DS 表格原语。矩阵保留每个套餐的行组、行组表头和 CTA 数据。 |
| 记录与系统状态 | 记录头像用 DS 行内身份，404 与错误页用 DS 页面标题。 |
| 共用外壳 | 保留现有 RC 的窄屏导航、Launcher 折行和 ADMIN 告警色适配。FW／DS 提供这些配置后可从产品样式删除。 |
| 调用验收、平台接入 | 保留紧凑证据区布局、历史回执宽度、回执面板焦点和验收卡片。移除已失效的 Radix 选择器和覆盖 DS 按钮字号的规则。 |
| Emberstorm | 保留 HUD、画布、侧栏、趋势图和专用暗背景焦点。趋势图样式与变量仅作用于竞技外壳。 |
| 开发样例 | 旧外壳、区域、画布和管理列表样式仅服务开发样例。它们仍有调用方，随 R5 的 FW 样例迁移收敛。 |

逐份核对应用内 9 份 CSS 与引用，源码合计由 2,342 行减至 1,981 行。根样式由 246 行减至 4 行。通用控件继续跟随 DS 的字体、密度与主题。

本地类型检查、261 项应用测试、文档编号检查及 Linux 容器构建通过。桌面确认品牌链接悬停无下划线、助手确认模式为 12px、首页外框 1536px 与正文 1440px。390px 下权益表格在容器内滚动，对话验收能从离线样例生成历史回执，回执下拉与触发器等宽且在视口内。浏览器从键盘启动 Emberstorm 后，首页最近记录指向该局详情，刷新后仍可读取。运营路由验证覆盖本地访问，真实员工会话留待发布验收。

### 产品样式入口

旧样式的“层外”指 CSS 声明没有写在 `@layer` 内。现有产品声明统一进入 `app/styles` 下的 `vxtpl` 层。根样式声明层顺序并加载 DS 和品牌。DS／FW 公共组件继续使用各自的样式入口和工具类。

| 文件 | 加载范围 |
| --- | --- |
| `shell.css` | FW 产品外壳的窄屏、Launcher 和运营标记适配 |
| `verification.css` | 权益、状态、平台接入和对话回执的专用布局 |
| `framework-examples.css` | `/system/frameworks` 开发样例 |
| `emberstorm.css` | `/play` 的画布、竞技界面和趋势图 |

状态页网格与验收摘要的固定尺寸由 CSS 声明。游戏运行时根据可用画布和悬停数据提供尺寸及坐标变量。首次渲染时读取已保存宽度偏好的脚本仍向 DS 提供数值。应用测试检查根入口和产品样式归属。

本次将应用 CSS 收敛为 5 份、共 1,964 行。262 项测试、类型检查和 Linux 镜像构建通过。浏览器复测首页宽度、标题链接、助手字号、桌面状态网格、390px 权益表格滚动、Launcher 分组单列及回执下拉。Emberstorm 复验了键盘焦点、运行时画布尺寸及最新记录刷新。

### 收尾状态与后续批次

CSS 收敛实现见 `b022f24`。PR 的静态检查、审计和密钥扫描已通过。构建和测试覆盖率任务均在冻结安装中因 GitHub Packages 下载 DS `18.0.0-rc.0` 返回 401 而停止。PR 的测试任务还要求稳定依赖组，恢复下载后需继续验证。 [PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123) · [CI 日志](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50741116223)

| 顺序 | 批次 | 交付与验收 |
| --- | --- | --- |
| 1 | R4 平台接入与运营配置 | 逐项核对客户接入、状态、权益及运营概览／接入页面的 API、权限、回执和现有组件。已支持的可读检查自动执行，涉及写入的验证按现有授权显式执行。关键能力缺少接口时显示「规划中」。用本地候选覆盖接入、拒绝及错误状态，并记录真实平台待验项。 |
| 2 | R5 开发样例与样式下沉 | 逐页迁移目录、三栏业务、全宽画布、管理表格。用真实操作复验宽度、侧栏、移动 Launcher 和 ADMIN 标记。对照公开 FW／DS 配置，删除已能由公共组件承载的适配，从 `framework-examples.css` 和 `shell.css` 报告可删除的规则及保留原因。 |
| 并行 | 正式候选的依赖与 CI | 先定位 vxtpl Actions 的包读取授权，再验证干净环境冻结安装。核对 DS 与 FW 稳定包的兼容版本，跑严格稳定依赖检查及 PR 必需检查。 |
| 最后 | 生产验收 | 在稳定候选上复验 Accounts 与 Workforce 两种会话、挑战与记录、助手附件和回执、平台接入。Required checks 全绿后按现有审批发布，再检查生产健康和关键路径。 |

## R4 平台接入与运营配置验收

| 页面 | 接口与权限 | R4 结果 |
| --- | --- | --- |
| 客户接入预检 `/platform-check` | `GET /api/platform-check` 读取 Accounts 发现、客户会话、C2 平台准入／权益及授权目录。开通落库和 ACK 读取要求当前客户工作空间通过准入。 | 页面进入后自动读取。Atlas 模型目录对有权益的调用方预检，模型执行选项仍限登记验收账号。开通 ACK 按当前开通版本核对已有本地成功记录。 |
| 客户真实调用 | `POST /api/platform-check` 逐次核对请求来源、当前工作空间、登记验收账号及实时准入。 | 四个入口分别执行 C3 计量回放、Atlas 路由、Atlas 模型直调、Runos 转换与回报。保留日限、已有幂等键及按范围恢复回执。进入页面只发起预检。 |
| 运行状态与权益矩阵 | `GET /api/status` 沿用 public／authed／off 配置；`/auth/session` 和 `/api/entitlement` 展示客户状态。权益矩阵来自统一套餐判定函数。 | 状态页显示实际会话和权益结果，区分网络失败、未登录和无产品准入。失败后可重新读取；权益矩阵保留离线规则示例，实际权益走客户预检。 |
| 运营概览 `/operations` | `/api/operations/access` 使用独立员工会话。已登记的配置、角色及审计权限定义尚无有效配置／角色管理／本地审计查询链路。 | 运营概览使用 FW `DashboardTemplate`。配置、角色和产品审计保留「规划中」。 |
| 运营接入 `/operations/integration` | `GET /api/operations/integration` 先核对 `integration.read`；成员目录单独核对 `members.read`。返回前复验当前运营范围。 | FW 自动预检注册、运营准入和成员目录。已接线的四项执行入口跳到独立客户门禁和对应动作。开通 ACK 的实时联验、事前预留、绝对水位及 Atlas 数据能力执行标为「规划中」。 |

本地 PostgreSQL 使用独立只读角色，以当前 ACK、旧版本 ACK、已停用工作空间和跨产品四组数据验证证据读取。自动化使用合成 Accounts／Workforce 与服务响应验证权限与回执。真实员工登录、平台生产回执及稳定依赖发布验证仍属生产验收。

类型检查、264 项应用测试和 Linux 镜像构建通过。浏览器复验 11 项预检、未登录时四个执行入口禁用且未发出写请求、跨系统联调清单展开、权益与状态页导航、状态 503 后重读恢复，以及运营未配置时 390px 门禁和 API 503。运营允许、拒绝及授权撤销由挂载测试覆盖。

## R5 开发样例与样式收敛

| 样例 | 当前装配 |
| --- | --- |
| 样例目录 | FW 产品目录、`page` 外壳、`DashboardTemplate` 和 DS `EntryCard`。开发目录按板块进入 Launcher，选择和批选页面保留在管理板块内。 |
| 三栏业务 | FW `workspace` 外壳与侧栏，右栏使用 FW 检查区挂载点和 DS `ShellPanelDock`。窄屏属性改用 DS `Drawer`，草稿和字数共用同一状态。 |
| 全宽画布 | FW `full` 外壳和共享 Header，画布用 DS 工具栏、信息折叠、空状态和聚焦控制。原生全屏沿用应用 Header 的操作。 |
| 管理表格 | FW `ListPageTemplate`、FW 侧栏和 DS 表格、面包屑、详情弹窗。批选使用 `DataTable` 的受控选择，筛选后全选保留其他行。单行选择示例保留独立 DS 复选框，因为原生选择列也会显示表头全选。 |

移除 `framework-examples.css` 的 429 行和对应旧外壳、账号、搜索、导航、画布及管理表格实现。应用剩 4 份 CSS、共 1,535 行。当前发布的 RC 没有 Header 紧凑触发器、Launcher 响应式分栏及 ADMIN 颜色配置。保留 `shell.css` 的兼容规则，并修复了窄屏工具组被 FW 的层外规则强制显示的问题。样例目录只对开发布局装配，生产路由返回 404。

264 项应用测试及类型检查通过。浏览器实测草稿字数同步、左栏收展、390px 属性抽屉与焦点返回、2400px 画布与 Escape 恢复、三种表格、筛选后批选、行详情和移动端切换。使用显示会话样本操作账号面板，默认／窄／宽正文为 1440／1200／1920px，外框为 1536／1296／2016px，左右各 48px。宽档刷新保留，320px 下账号入口可见，Launcher 三组单列。

桌面原生全屏可进入及退出，普通产品首页 Launcher 保持原有分组，运营门禁实测保留橙色 ADMIN。真实员工会话下的运营应用外壳随生产验收复查。

## 正式候选依赖、CI 与生产验收

| 批次 | 已验证 | 放行条件 |
| --- | --- | --- |
| 依赖与 CI 修复 | `6b7a6ca` 将 `mysql2` 锁为 `3.25.0`。RC 冻结安装、类型检查和 264 项应用测试本地通过。远端 `audit`、`quality-gate`、`gitleaks` 和 CodeQL 通过。 | `build` 和 `test-coverage` 在包下载阶段均返回 401。为本仓提供能读取 `@vxture` 和 `@vxturestudio` 的 `NODE_AUTH_TOKEN`，随后重跑。DS `18.0.0` 已发布，四个 FW 包仍只有 `1.0.0-rc.0`。待 FW `1.0.0` 发布后，精确锁定五包并通过 registry 冻结安装、严格稳定依赖检查和 PR 必需检查。 |
| 生产验收及发布 | 将 FW 主干 `aa9f5c56606fc5154f75061ccfd494191888e2c7` 的四份 `1.0.0` 工程包与已发布 DS `18.0.0` 装入隔离副本。严格 peer 校验、类型检查、264 项应用测试、14 项合成双平面测试及 Linux 镜像构建通过。 | FW 稳定版需要同源码的八类正式材料及受保护的包发布。真实 vxtpl、Figma 对照、平台回执和用户视觉验收需齐备。产品 PR 通过后按既有生产流程发布，并复验真实 Accounts、Workforce、工作记录、助手及平台回执。 |

在本地生产形态镜像中，首页、工作列表、游戏、助手、运行状态、客户接入与运营门禁返回 200，未配置的运营诊断返回 503。浏览器确认默认外框 1536px、正文 1440px、品牌悬停无下划线、确认模式 12px、游戏记录刷新后可读取，匿名接入的四个执行入口禁用。该轮用本地会话样本及隔离 tarball，仍需真实平台和 registry 安装证据。

当前生产健康接口返回 `v0.4.15`（`e866db0d`）。公开首页可访问，匿名业务请求按现网门禁处理。生产 doctor 读取到 PostgreSQL、Redis 及 Atlas／Runos 配置，服务回执仍需登录后核验。现网 `/api/operations/access` 返回 503 与 `registration-unavailable`，真实运营验收需要平台 Workforce 注册及生产配置。生产仍运行旧版本。

[产品 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123) · [产品 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50986136242) · [FW 工程验收](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50268794686) · [FW 稳定版发布流程](https://github.com/vxture/framework-release-control/actions/workflows/publish-stable.yml)

### FW 主干 CI 原件复验

从 FW 运行 50268794686 下载工程产物 17213339113，逐份验证四个 1.0.0 归档摘要和 manifest。原件与前一轮本地打包摘要不同。本轮使用 CI 原件和 registry DS 18.0.0，在隔离副本验证 vxtpl 提交 f56e56e。严格 peer 冻结安装、类型检查、264 项应用测试、4 项身份预检测试、14 项合成双平面验收和 Linux 镜像构建通过。

新镜像的浏览器复验确认 1536px／1440px、品牌链接悬停无下划线、确认模式 12px、四个匿名执行按钮禁用，以及从首页打开实跑挑战详情、刷新仍保留同一记录。临时副本保存四包摘要及消费者报告。仍需真实平台验收材料、FW 受保护发布和产品 registry 冻结安装。vxtpl 在下载 DS 包时返回 401。仓库级包读取凭证已保存，随后以新提交启动 CI，验证 GitHub Packages 冻结安装。

[FW 主干运行](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50268794686) · [最新产品 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50988072357)

### 包读取恢复与稳定版验收状态

仓库级 `NODE_AUTH_TOKEN` 更新后，新运行确认账户认证和锁文件中八个包的读取授权有效。产品提交 `311d870` 的 RC 分支 CI 全部通过，PR 的构建、静态检查、审计、密钥扫描及 CodeQL 通过。PR 的 `test-coverage` 已通过冻结安装，在严格稳定包检查处拒绝当前五个 RC 依赖。剩余依赖工作是等待 FW 正式四包，随后将 vxtpl 锁定到 DS 18.0.0 与 FW 1.0.0 并重新跑 PR 检查。

复核 Figma 的首页统计原型为 1440px，标题列 354px。候选首页在 1920px 视口中实测统计区与标题列分别为 1440px 和 354px。Figma 的 Launcher 业务示例有三组，面板宽 768px。vxtpl 候选显示两组产品入口，桌面实测 456px，390px 视口中实测 342px，两组同列。此处记录页面结构对照。完整设计与视觉验收、候选的真实 Accounts／Workforce 会话及平台回执仍待验证。现网 Workforce 入口继续返回 `registration-unavailable`。

[仓库包读取诊断](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50992907952) · [RC 分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50992908253) · [PR 稳定包门槛](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50992915914) · [Figma 首页](https://www.figma.com/design/2dlR42seWXdkTOrbqOJqNj?node-id=15-137) · [Figma Launcher](https://www.figma.com/design/2dlR42seWXdkTOrbqOJqNj?node-id=42-3308)

### 现网客户接入验收

生产 `v0.4.15`（`e866db0d`）使用登记的客户账号与工作空间复验。10 项预检通过，涵盖 Accounts、OBO 换票、C2 准入与成员、active / pro 权益、当前开通状态、Atlas 授权及 Runos 发现。

四项实际调用均返回回执。C3 对 `vxtpl.chat.messages` 入账，按原计量键重放返回同一事件，平台反馈额度未覆盖。Atlas 按 `chat/default` 路由及 `deepseek-v4-flash` 直调均返回推理结果。Runos `markitdown.document-to-markdown` 转换成功并确认结果回报。浏览器刷新并重跑预检后恢复四份原回执。

上述记录对应现网客户基线。FW 稳定候选还需复跑真实客户与员工会话，并核验 C3 额度覆盖、生产回调与登出。控制仓 `publish-stable` 尚无运行，审批项会在正式发布运行进入受保护环境时出现。

[生产接入演示](https://vxtpl.ruyin.work/platform-check) · [FW 正式发布](https://github.com/vxture/framework-release-control/actions/workflows/publish-stable.yml)

### 正式候选视觉对照

使用 FW 主干 CI 原件构建的 vxtpl 候选，以 1920×889 核对首页、三栏、全宽画布、管理表格、客户门禁、运营门禁、平台接入和助手。另以 390×844 核对首页、运营门禁、平台接入与助手，四页均无文档级横向溢出。当前 PR 在该镜像构建之后的变更集中于文档。

| Figma 参考 | 浏览器结果 |
| --- | --- |
| 首页 `23:2` 和统计条 `15:137` | 主内容 1440px、外框 1536px、共用 Header 48px。统计区沿用 354px 标题列。业务内容为 vxtpl 挑战数据。 |
| 三栏 `23:646`、画布 `23:984`、管理 `23:1432` | 三栏样例具有导航、正文和属性面板。管理外框／正文为 1536／1440px。全宽画布为 1920px，Header 48px。 |
| 客户门禁 `23:1051`、运营门禁 `128:1529` | 客户门禁检查不可用状态，Header 64px、有底部法务区。运营不可用原型 Header 为 48px，候选使用 64px 公共入口 Header，保留橙色 ADMIN 和卡片边框。 |
| Launcher `42:3308` | Figma 业务示例三组、宽 768px。候选 vxtpl 两组，桌面 456px，390px 视口下 342px 单列。 |
| 平台接入 `112:867` | 候选保留预检、真实调用、人工联调三段。Figma 示例宽 1440px、内宽 1344px，候选在 1920px 视口中正文为 1440px。已登录真实数据展示仍需候选环境复验。 |

完成的是上述结构与尺寸核对，运营 Header、Launcher 和接入画板差异已记入评审。助手画布和对话区已浏览，缺少本轮可绑定到同版本的 Figma 节点，完整视觉签核仍开放。

[首页设计](https://www.figma.com/design/2dlR42seWXdkTOrbqOJqNj?node-id=23-2) · [运营门禁设计](https://www.figma.com/design/2dlR42seWXdkTOrbqOJqNj?node-id=128-1529) · [平台接入设计](https://www.figma.com/design/2dlR42seWXdkTOrbqOJqNj?node-id=112-867)
