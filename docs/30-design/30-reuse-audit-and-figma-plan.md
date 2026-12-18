# Vxtpl 复用基础分析与 Figma 交付方案

日期：2026-11-28，Asia/Shanghai。
状态：当前工作区审查结果与建议；已完成第一轮 Figma 桌面设计基线，组件契约尚未冻结。
范围：Vxtpl、CoSpace、Yucer、页面套件 v2.3.0-rc。仅新增分析文档，保留已有修改。

## 1. 结论

Vxtpl 已有可运行的产品工程、平台接入和页面框架，不需要另起一套模板。
当前需要完成的是统一设计基线、验证组件边界、建立 Figma 与代码的对应、验证新产品生成及后续升级。
“复制后能运行”与“公共修复能持续复用”是两个验收条件，目前后者仍需补齐。

按用户的先后顺序，先把页面体系整理到 Figma，再据此完成可复用代码。
现有 HTML 用于确认结构和交互，现有应用用于验证真实状态，Figma 负责组件与页面设计交付。
Token 仍遵守已有 DS 权威规则，不能在三处分别维护数值。

## 2. 审查边界与来源

| 来源 | 实际位置与证据 | 本次用途 |
| --- | --- | --- |
| Vxtpl | 当前仓库，分支 `codex/vxtpl-template-foundation`，存在大量已跟踪修改和未跟踪源码 | 以当前文件判断已有能力，不把未提交内容称为已发布 |
| 旧 HTML | `docs/30-design/20-framework-preview/vxtpl-framework-v1.12.html` 与说明、总览图 | 冻结参考，保留历史版本 |
| 新页面套件 | `D:\MyWebSite\Vxtpl-通用产品页面套件-v2.3.0-rc` | 分离的模型、样式、交互、模板及 React 用法 |
| CoSpace | `D:\MyWebSite\vxturestudio\vxture-cospace` | 公开入口、首页、作业布局、管理与真实画布需求 |
| Yucer | `D:\MyWebSite\vxtureagents\vx-agent-yucer` | 管理导航、业务三栏、助手上下文和窄屏工具可达性 |
| 平台规范 | `D:\MyWebSite\vxture\vxture-platform` | 本机实际规范仓；旧指针只到父目录 |
| DS 源码 | `D:\MyWebSite\vxture\vxture-design` | 设计系统独立仓；本地 checkout 不能自动代表已发布版本 |

本次读取代码与文档，查看已有 HTML 总览图，并构建、测试独立页面套件。
未对三个产品执行全量浏览器对比，未验证目标环境登录、权益、平台调用或生产发布状态。
旧文档中的测试和发布记录是历史证据，不能代替本次验收。

## 3. Vxtpl 已有基础

| 层次 | 已有实现 | 对后续产品的价值 | 待补齐 |
| --- | --- | --- | --- |
| 工程 | pnpm、Next.js App Router、React、TypeScript、PostgreSQL、Redis、Prisma、CI/CD 与 guardrails | 复用建仓、构建、部署与数据治理 | 在干净生成工程中重新验证 |
| 平台接入 | `auth/`、`entitlement/`、`provisioning/`、`usage/`、`lib/s2s-token.ts` | 身份、准入、开通、计量、上游票据 | 与目标平台联调，保留独立回执与故障证据 |
| 公共外壳 | `framework/product-chrome.tsx`、`product-navigation.tsx`、`session-control.tsx` | Header、范围、账号、搜索、偏好与公共操作 | 明确可配置部分与共享机制，避免产品直接复制修改 |
| 首页 | `(product)/home/`、`workspace-headline.tsx`、`recent-work-card.tsx` | 工作入口、概览、最近工作与完整工作列表 | 数据适配接口应与游戏领域解绑 |
| 业务布局 | `workspace-regions.tsx`、`product-content.tsx`、`business-page-header.tsx` | 左中右四种组合、中栏保留、容器响应式与抽屉 | 侧栏关闭和停靠切换会条件挂载内容，侧栏草稿须由外部状态或明确策略保护 |
| 全屏画布 | `canvas-workspace.tsx` | 稳定舞台、专注与浏览器全屏、信息浮层 | 当前用于框架示例，地图能力由产品实现 |
| 门禁与恢复 | `access/`、`gate/` | 公开入口、身份与权限状态、恢复覆盖层 | 离线门禁状态与实际 `AccessState` 逐项映射 |
| 管理与资源 | `system/frameworks/management/`、`system/frameworks/resources/` | 导航、表格选择、资源目录和文档样例 | 资源属于业务页面组合，仍归五类框架体系 |
| AI 示例 | `chat/`、`runos/` | 独立聊天和右侧助手接线 | UI 会话状态、范围隔离和服务适配明确分层 |
| 产品生成 | `scripts/init/create-product.mjs`、`rename-product.mjs`、`scripts/doctor/check-product.mjs` | 受管文件选择、品牌派生、可选示例、分层诊断 | 发布版本来源、两个新标识的端到端验收、公共能力升级路径 |

重要实现细节：`WorkspaceRegions` 的中栏位置保持稳定，但侧栏内容会在关闭时卸载，且停靠与抽屉使用不同结构。
因此不能从“中栏草稿保留”推出“所有侧栏本地状态都保留”；Figma 注释与组件契约应分别说明。

## 4. 两个对标产品的取舍

### CoSpace

重点读取 `apps/workbench/src/layout/home-layout.tsx`、`workspace-home.tsx`、
`layout-framework.css`、`workspace-assistant.tsx` 与 `docs/30-design/workspace-framework.md`。

复用公开入口、工作概览、展示/作业/管理布局、真实容器下的响应式需求。
场景、发布、模型、地图 SDK 和空间权限保留在 CoSpace，不纳入默认模板。
CoSpace 是 Vite 与 React Router 应用，Vxtpl 是 Next.js 应用，公共视觉与布局组件不应强依赖 Next 路由或服务端会话。

### Yucer

重点读取 `portals/app/app/(app)/components/app-shell.tsx`、`admin-nav.tsx`、
`workspace-scope.tsx`、`copilot-chat.tsx` 与首页。

复用管理导航组合、业务上下文插槽、助手展开模式与窄屏工具可达性。
销售判断、商机、营收及领域权限保留在 Yucer。
其既有修复说明工具不能依附可隐藏侧栏，导航 Frame 也不能重复套装。
Yucer 首页是销售判断工作台，适合作为业务组合验证样本；模板首页不应固定成销售看板。

## 5. 已确认的问题与优先级

| 优先级 | 问题与证据 | 处理方向 |
| --- | --- | --- |
| P0 | 设计基线分叉：仓内 HTML 1.12；外部套件 v2.3.0-rc；实施文档仍有“应用待实施”描述，当前代码已有实现 | 建立一次来源与版本对照；选择经验证的当前基线，历史文件保留 |
| P0 | DS 不一致：Vxtpl 声明 `^5.0.0`，实际安装 5.0.0；CoSpace 使用 15.6.1 归档；Yucer 声明 `latest` | 验证一个明确的 system/ui/tokens 组合，记录 lock 和 RSC/图标/样式兼容性，不直接批量升级 |
| P0 | 外部套件与应用有独立的模型、CSS 和交互；同类 Header、状态与宽度会漂移 | 以稳定标识建立组件映射，优先共享配置/状态数据或生成预览，减少人工双写 |
| P1 | 代码主要位于 `portals/app/app/framework`，含 Next、会话及品牌引用 | 先确认契约，再提取与路由无关的页面组件；Next 接入留薄适配 |
| P1 | 仅有局部 `product.config.json`，品牌还在 shared，导航和模块配置分散 | 保留必要分层，建立经 schema 验证的产品 manifest，明确每项唯一归属 |
| P1 | 中栏、侧栏、独立对话与恢复覆盖层的生命周期不同 | 分别定义状态所有者、关闭/重开、范围切换和未保存草稿行为 |
| P1 | 有生成工具不等于已建立持续升级机制 | 基础工程用模板生成；共享组件通过版本升级；业务样例按需安装 |
| P1 | 新 RC 尚未完成完整回归 | 解决已发现的断言差异，再进行浏览器和工程验收 |
| P2 | 文档仍引用旧平台目录，平台标准索引也存在旧的 Figma 真值源摘要 | 在所属权威仓核实并修正指针与摘要，不能改写现行 Token 权威边界 |

`app/ds.tsx` 已记录 Next RSC、星号导出和图标 client boundary 的兼容问题。
这类问题必须纳入版本验收，不能只依据页面外观一致或类型检查成功。

## 6. 规范与 Figma 的关系

已读取平台 `docs/10-standards/040-design-system-package-convergence.md` 与
`065-design-token-pipeline.md`。
后者第 1 节明确：DS Token 产出是真值源，方向为 **DS → Figma / 产品**。
因此“先沉淀到 Figma”指先完成页面结构、组合、状态和交互设计，不意味着重建颜色、字体和间距的权威来源。

Figma 引用已有 DS Library 和变量；缺少变量或组件时，先定位 DS 的缺口，再在对应权威源修订并同步。
离线套件中的等价值只作为离线投影，需记录来源版本与差异。
本文件是 Vxtpl 的分析与执行方案，不新增组织标准。

## 7. Figma 文件组织

建议文件名：`Vxtpl / Product Template`。已有文件时沿用它；已有 DS Library 时复用它。

| 页面 | 交付内容 |
| --- | --- |
| `00 Readme` | 版本、范围、DS Library/版本、HTML 与代码来源、状态图例和变更记录 |
| `01 Foundations` | 引用语义变量、文本/效果样式、图标、深浅主题及密度；不重复建立 DS 原子库 |
| `02 Components` | Header、Footer、范围/账号入口、侧栏、页标题、工作卡、管理表格、助手与恢复层 |
| `03 Frameworks` | 首页、业务、画布、门禁、管理五类框架的 Auto Layout 主组件 |
| `04 Page Templates` | 公开首页、工作首页、全部工作、资源集合、资源详情、文档、对话、管理列表/详情 |
| `05 States & Flows` | 登录/恢复/退出、权限、订阅、故障、空态与加载；连接真实状态映射 |
| `06 Product Examples` | Vxtpl、CoSpace、Yucer 三套内容适配，尽量使用同一主组件的实例 |
| `07 Review & Handoff` | 宽度与主题检查、交互原型、代码路径、验收状态及待处理差异 |

每个交付组件使用可编辑文本与图层、Auto Layout、适当的 Fill/Hug/固定尺寸和实例属性。
截图可保留在参考区，不能作为可复用组件的交付物。
HTML 导入可用于获得初始结构，但导入后仍需去掉绝对定位堆叠、重复样式与脱离主组件的副本。

## 8. Figma 到代码映射

下表是首批组件清单；命名是交付建议，不宣称对应 Figma 节点已创建。

| 稳定标识 / Figma 组件 | 当前代码或来源 | 关键属性与状态 |
| --- | --- | --- |
| `shell.header` / `Shell/Header` | `framework/product-chrome.tsx`、DS ShellHeader | public/workspace/business/canvas/gate/management 组合；显示名、导航、工具插槽 |
| `shell.footer` / `Shell/LegalFooter` | DS ShellLegalFooter | 仅公开首页与独立门禁；法律链接与小屏换行 |
| `scope.trigger` / `Shell/Scope` | `session-control.tsx`、DS ShellScopeButton/Panel | 组织与工作空间、资源可用/未知、选中项 |
| `account.panel` / `Shell/Account` | `session-control.tsx`、DS ShellUserMenu/PreferencePanel | 身份、语言、主题、密度、字号、宽度 |
| `frame.home` / `Frame/Home` | `(product)/home/page.tsx`、`workspace-home.css` | public/overview；工作摘要、监测、最近工作各自加载和失败 |
| `frame.business` / `Frame/Business` | `workspace-regions.tsx`、`product-content.tsx` | 左右栏四种组合；一级/二级；停靠/抽屉；中栏不可隐藏 |
| `frame.canvas` / `Frame/Canvas` | `canvas-workspace.tsx` | 普通/专注/全屏；舞台保持；浮层与拒绝全屏反馈 |
| `frame.gate` / `Frame/Gate` | `access/entry-shell.tsx`、`entry-card.tsx`、`product-gate.tsx` | 公开外壳、独立状态、页面内恢复 |
| `frame.management` / `Frame/Management` | `system/frameworks/management/`、DS Sidebar | 展开/收起导航、可选右面板、长表独立滚动 |
| `work.card` / `Work/Card` | `recent-work-card.tsx`、`inline-person.tsx` | 类型、状态、人员、阶段、有效百分比/未知、时间、进入 |
| `content.header` / `Content/Header` | `business-page-header.tsx`、DS ViewHeader/Breadcrumb | 标题、说明、操作、上级路径与长文本 |
| `management.table` / `Management/Table` | `management-table.tsx` | 只读/逐行/全选；未选/部分/全选；空/加载/失败 |
| `assistant.panel` / `Assistant/Panel` | `chat/assistant-panel.tsx` | 420/560 宽度、窄屏抽屉、空会话/消息/发送/错误/恢复 |
| `resource.workspace` / `Template/Resources` | `system/frameworks/resources/`、页面套件资源样例 | 集合/详情/文档、源码/预览、版本与草稿 |

框架属性与业务属性分开。主题与密度通过变量模式处理，页面内容通过实例属性或插槽处理，避免创建所有属性的笛卡尔积。
交付时给每个稳定标识补齐真实 Figma node URL、源代码路径、DS 版本和验证状态。

## 9. 首轮 Figma 验收

先完成五类框架及 Header/Footer、门禁/恢复、助手这组高复用对象，再扩展资源和业务样例。

- 桌面主要设计宽度 1440px，另检查 360/768/1024/1920/2440px；测试中区分画板宽度和可用容器宽度。
- 中内容盒三档上限 1280/1536/1920px；桌面内边距各 48px时净宽分别为 1184/1440/1824px。边距随容器规则变化。
- 工作 Header 48px、公开 Header 的 64px 预设，工具 32px、普通图标 16px、AI 图标 24px，均绑定所选 DS 版本对应变量。
- 左栏 256px、管理收起 64px，助手 420/560px；窄屏抽屉不占中栏宽度。
- 单中、左中、中右、左中右均有实例；布局变化不被表达为销毁工作内容。
- 深浅主题、长产品名、长组织名、无头像、未知资源、空内容、加载与失败均有检查样本。
- 原型连接入口、开合侧栏、范围选择、助手、登录恢复与错误回退；标注 Esc、焦点返回和未保存草稿规则。
- 每个主要页面能追到主组件及稳定标识，颜色和文本样式有明确来源。

键盘、焦点陷阱、屏幕阅读器、真实权限与草稿恢复仍需代码运行验收，Figma 原型不能证明这些运行行为正确。

## 10. 实施顺序与放行条件

| 阶段 | 交付 | 放行条件 |
| --- | --- | --- |
| A 基线整理 | 设计来源表、DS 版本组合、Figma 文件与库、页面/状态清单 | 来源确定、已知差异登记；不冒称 RC 已冻结 |
| B Figma 沉淀 | 五类框架、公共组件、关键状态、响应式实例与原型 | 可编辑、实例化、绑定变量、代码映射可查 |
| C 可复用代码 | 路由无关的页面组件、产品 manifest、框架适配、独立样例 | 产品仅提供品牌/导航/数据/业务，不重写公共机制 |
| D 双产品验证 | CoSpace 展示/画布与 Yucer 管理/助手的代表页面接入 | 同一组件契约能覆盖差异，避免业务字段进入通用包 |
| E 模板发布 | 干净生成的两个产品、锁版本、升级说明与验收证据 | 新工程类型/构建/关键测试通过；旧工程可验证升级 |

工程结构建议沿用现有包体系：DS 负责基础组件，公共页面组合形成清晰的版本边界，Vxtpl 提供 Next 集成和可运行示例。
只有验证跨路由/跨产品需求后再确定是否新增包，避免先发布一组耦合当前应用的组件。

## 11. 本次验证记录

Node 24.14.0，pnpm 10.30.3。

1. 直接在 RC 源目录运行测试：缺少构建产物 `manifest.json`，因此不能在未构建目录中判断交付包是否有效。
2. 从原源码向新目录构建，未覆盖原件：
   `output/reuse-audit-page-kit-20261128/`。
   构建成功，45 个离线样例、156 个受校验文件；构建内的 release 校验通过。
3. 在新交付目录执行 `node --test tests/*.test.mjs`：11 项中 10 项通过、1 项失败。
   失败位置 `tests/package.test.mjs:169`：正则仅接受 `href="assets/fonts.css"`，生成结果为等价相对路径 `href="./assets/fonts.css"`。
   这是断言与生成规则的不一致；建议使用路径解析验证资源存在与归属，并确认其他断言后重跑。未修改原始 RC 测试或生成代码。
4. 未重新运行应用全量测试或生产构建，本次没有应用代码变更；既有工作区测试状态不在本文中宣称通过。

## 12. Figma 当前依赖

2026-11-28 已完成官方 Figma MCP OAuth 授权，并通过账号与文件读取验证。
目标文件为 [Vxtpl Product Template](https://www.figma.com/design/2dlR42seWXdkTOrbqOJqNj)。
已订阅现有 Vxture-Design-System，未另建原子组件库。

## 13. 第一轮 Figma 实际交付

采用官方 Figma 插件的 `figma-use`、`figma-generate-design` 与
`figma-generate-library` 工作流。先采集当前 HTML，确认视觉后将其整理为原生可编辑框架组件。
采集参考已删除；页面实例关联以下主组件，未交付整页截图冒充组件。

| 对象 | Figma 节点 | 本轮能力 |
| --- | --- | --- |
| 交付说明 | `25:4` | 来源、操作、版本与待办 |
| 工作 Header | `13:79` | 48px，DS 品牌/范围实例，32px 工具，区域控制布尔属性 |
| 首页 | `15:610` | 工作概览桌面基线，共用 Header |
| 业务 | `17:380` | 左右栏属性控制四种组合，中栏始终保留并扩展 |
| 画布 | `18:198` | 稳定舞台，Show chrome 属性 |
| 门禁 | `19:487` | 状态标题、主操作、提示文本属性，公开 Header 与法律 Footer |
| 管理 | `20:467` | 导航、平铺标题/工具栏与表格的原生基线 |
| 产品标识 | `14:53` | Vxtpl SVG，作为 DS 品牌内的可交换实例 |
| 装饰图形 | `22:200` | 原 SVG 的 CSS 混色导入问题已修复；描边与填色绑定 DS |

页面 `1:2` 为主组件，页面 `1:3` 为五类页面与四种业务分栏实例。
业务三栏量测为 256/1244/420px；左中时中栏 1664px，中右时 1500px，仅中时 1920px。
内部内容盒独立限制在 1536px 并居中。

已截图目视复核五类桌面主组件、仅中业务和交付说明；字体读取确认 Inter、Funnel Display、Geist Mono。
本轮发现采集器无法正确解释 SVG 的 CSS `color-mix`，已用源码 SVG 重建原生图形并绑定颜色。

这仍是桌面设计草稿：除 DS 品牌/范围和共享 Header 外，部分控件、工作卡、导航及表格仍为采集后整理的原生图层，尚未全部替换为 DS 子组件；全量语义变量绑定、深浅主题、移动画板、门禁全状态、助手、原型及 Code Connect 均待完成。
`vxture-design` 代码与 Figma 已发布 Library 本轮未发版；DS 主文件仅保留先前建立的 Product Shell 草稿说明。
后续状态账本为本地 `output/figma-design-state-20261128.json`，发布前应将稳定组件映射写入正式交付记录。

## 14. 智能体交互框架推进

后续已新增六类原生智能体设计组件和复用 Banner 的恢复图案，均位于 DS 文件的草稿页，
以及桌面深浅色、360/420/560/768 助手、长文案和移动任务/上下文往返原型。
新增路由无关交互模型和首个受控回执 UI，相关 19 项测试及 TypeScript 检查通过。
详情、设计映射和剩余验收以 [通用智能体设计框架](40-agent-framework.md) 为准。
设计依旧未发布；当前产品 DS 版本兼容、Figma 排版角色、移动输入字号、其余 UI、真实服务适配和跨产品验收尚未完成。
