# vxtpl 当前尺寸引用与组件消费审计

更新：2026-11-30。只保留当前仍存在的非 default 引用、组件差异和待审项；已修正项不再列入。本文是当前工作区事实清单，不新增尺寸标准，不代表浏览器验收。

当前快照补充：后续代码已变化，最新78份TSX/15份CSS、原生控件与自定义边界见[61号审计](61-ds-consumption-boundaries.md)。本文件早先数量不作为最新覆盖率；执行scripts/design/inventory.cjs取得当前逐处清单。

## 1. 还有多少不是 default

审计范围：`portals/app/app`，含未提交代码；76份TSX、14份CSS、3070行CSS。静态JSX引用计数，不是运行时实例数；循环、条件分支、DS内部渲染均会改变实例数。

依据：消费包 `@vxture/design-system 17.0.0`、`design-ui 14.0.0`、`design-tokens 6.0.0`；对应源码位于 `D:/MyWebSite/vxture/vxture-design-controls/packages`。尺寸以默认密度、默认文字、根字号16px为基准。

| 组件族 | 当前引用 | default情况 | 剩余非 default | 如何理解 |
| --- | ---: | --- | ---: | --- |
| Button | 52 | 显式default23、默认default16、icon-default6 | **7**：xl3、sm4 | icon-default属于default方形按钮，不算非default |
| StatusBadge | 31 | 默认default29 | **2**：显式sm2 | 普通常规20；两处16角标 |
| Icon（直接引用） | 25 | 默认几何16，与显式sm16处相同 | **9**：md4、lg5 | 独立字形API；没有default名称，按默认16几何判定 |
| Input | 1 | 默认default1 | **0** | 32px高 |
| NativeSelect | 5 | 默认default5 | **0** | 32px高 |
| SelectTrigger | 1 | 默认default1 | **0** | 32px高；尺寸设在Trigger，不在Select根节点 |
| Textarea | 3 | 默认default3 | **0** | default是最小高度80px，不是32px |
| SegmentedControl | 1 | 默认default1 | **0** | 常规变体32px高 |
| ShellHeader（公开页） | 1 | height不是控件size | **1处height=xl** | Header尺寸族xl64；CSS同样指定64px |
| Stack / Grid | 9 / 1 | gap=md分别8 / 1 | **1处gap=xs** | 布局间距，不计入控件非default |
| ShellIconButton | 16 | 固定外框32px，无size API | 不适用 | 默认内图标16；Launcher内24；特殊身份图形另有契约 |
| Checkbox | 3 | 无size API | 不适用 | 可见框16px，勾形12px |
| Card / SectionHeader / EmptyState等 | 见第5节 | 无统一size API | 不适用 | 不把组件内部的空间令牌xl误算成产品尺寸例外 |

**可比的size API引用：剩余18处不同于默认尺寸 = Button7 + StatusBadge2 + Icon9；其中按钮之外11处。** 这个数是引用库存，不是缺陷数。另有1处Header高度xl、1处Stack间距xs，分开统计，不能累加成控件错误。

## 2. 当前剩余非 default 明细

以下源码路径均相对 `portals/app/app/`；行号为本次快照，后续编辑可能移动。预览地址用于定位页面，组件出现仍取决于页面状态。

### 2.1 Button：7处

| 剩余引用 | 档位 | 源码 | 预览 | 当前判定 |
| --- | --- | --- | --- | --- |
| 首页Hero主/次操作，3个条件分支 | xl48 ×3 | `(product)/home/page.tsx:49,54,56` | [首页](http://localhost:4000/home?sample=full) | 保留首屏重点操作；同一状态通常显示2个按钮 |
| 消息复制 | sm28 ×1 | `framework/agent-message.tsx:36` | [智能体工作区](http://localhost:4000/system/frameworks/agent/workspace) | 保留消息附属操作 |
| 打开核验回执 | sm28 ×1 | `chat/page.tsx:378` | [AI对话](http://localhost:4000/chat) | 保留附属工具 |
| 回执折叠/展开、回到最新 | sm28 ×2 | `chat/chat-verification.tsx:72,116` | [AI对话](http://localhost:4000/chat) | 保留局部辅助操作 |

门禁的48px动作由既有门禁实现控制，不是上述DS Button xl引用，见第6节。

### 2.2 StatusBadge：2处非default

普通29处省略size，继承DS default=20px，已符合常规引用，不再逐项列出。仅session-control.tsx的Header档位、组织类型两个角标显式sm=16px，保留紧凑身份附注用途。已移除xs兼容名引用。

### 2.3 Icon：9处不同于默认16px

| 档位 | 源码与行号 | 用途判定 |
| --- | --- | --- |
| md20 ×1 | `(product)/home/page.tsx:45` | owner指定20px品牌星芒 |
| md20 ×2 | `(product)/platform-check/page.tsx:196,300` | 检查组标识 |
| md20 ×1 | `system/frameworks/resources/page.tsx:82` | 资源条目标识 |
| lg24 ×1 | `access/entry-card.tsx:43` | 门禁提示/入口标识 |
| lg24 ×1 | `access/product-gate.tsx:159` | 门禁提示 |
| lg24 ×1 | `chat/page.tsx:366` | 空状态标识 |
| lg24 ×1 | `system/frameworks/canvas/page.tsx:29` | 画布标记 |
| lg24 ×1 | `system/frameworks/operations/page.tsx:61` | 空状态标识 |

16处显式sm=16与DS17省略尺寸相同，不再作为尺寸例外列出。判定：这些用途允许不同字形尺寸，不建议全部升级到md20。DS组件内部自动生成的图标不在25处直接引用内；PNG/GIF/SVG素材也不在这个计数内。

### 2.4 其他尺寸命名：独立记录

- `framework/product-chrome.tsx:40`：公开Header `height="xl"`，64px；`product-framework.css`的公开Header变量也为64px。登录后Header48px是另一种上下文，不是普通按钮尺寸分歧。
- `(product)/entitlement-matrix/page.tsx:68`：`Stack gap="xs"`，默认8px，用于紧凑说明项。
- **Stack/Grid的gap="md"实际映射到space-lg，默认24px，不是space-md16px。** 当前8处Stack、1处Grid使用此映射。消费端不能仅凭档名推断像素；这是DS命名事实，若统一命名须在DS评估兼容迁移。

## 3. 交互、标签、图标的 default 详情

以下是DS默认样式，不等于所有带业务className的最终浏览器结果。px/py为单侧内距；没有写py的单行控件由flex垂直居中。组件本身一般不带外边距，区块距离由父布局决定。

| 组件及当前引用 | default大小 | 文字（默认文字设置） | 内部留白、配图 | 备注 |
| --- | --- | --- | --- | --- |
| Button，52 | 高32；icon-default为32×32 | label14 / 500 | 水平10；gap8；配图16；icon-default无水平文字留白 | 边框1，圆角8；本行只是基线，非default引用见上表 |
| Input，1 | 高32；宽100% | body14 / 400 | 水平10，无显式py | 边框1、圆角8；移动断点输入文字至少16 |
| NativeSelect，5 | 高32 | body14 / 400 | 左10、右32；箭头16，距右10 | 右侧留白给箭头；移动输入文字至少16 |
| SelectTrigger，1 | 高32 | body14 / 400 | 左右10；gap8；箭头16 | Trigger是button，不继承原生输入的移动字号规则 |
| Textarea，3 | 最小高80；内容可增长 | body14 / 400 | 左右10、上下8 | 独立最小高80，不随密度变化；移动文字至少16 |
| SegmentedControl，1 | 外高32；每项最小宽32 | label14 / 500，选中600 | 每项左右10；项内图文gap4；配图16 | 常规变体；偏好面板的preference变体另见第5节 |
| Badge/StatusBadge，31 | default高20 | label-small12 / 500 | 左右8；gap4；配图12 | sm16、lg24；单行标签leading-none；md兼容旧24 |
| Icon，25直接引用 | 默认16×16（显式md仍20） | 无 | 无内外留白 | sm16、lg24；图标不能独立推断按钮点击区 |

文字行高：14px角色的基础行高20px，12px角色16px，16px角色24px。中文 `:lang(zh)` 排版策略可增加行高，不能把基础行高当作所有节点的最终computed值。

普通Button/Input/NativeSelect/SelectTrigger/SegmentedControl的xs/sm/default/lg/xl高分别24/28/32/40/48px；Badge常规sm/default/lg独立为16/20/24px；旧md/xs/xl为兼容入口；Icon又是独立的字形尺寸。字体没有要求一律使用名为md的角色。

## 4. 密度与文字设置如何组合

控件档位决定目标高度；密度主要改变布局留白。文字设置改变文字角色，不将普通default控件从32px自动变成40px。

| 令牌/结果 | 紧凑 | 默认 | 宽松 |
| --- | ---: | ---: | ---: |
| space-2xs（小gap） | 2 | 4 | 6 |
| space-xs（按钮gap等） | 4 | 8 | 10 |
| space-sm（default水平内距等） | 6 | 10 | 16 |
| space-md（面板留白等） | 8 | 16 | 24 |
| space-lg（Stack/Grid gap=md） | 12 | 24 | 32 |
| space-xl（Card留白等） | 16 | 32 | 40 |
| space-3xl（空状态纵向留白） | 32 | 48 | 56 |
| control-md高度 | 32 | 32 | 32 |
| badge default高度 | 20 | 20 | 20 |
| Icon省略尺寸字形 | 16 | 16 | 16 |
| Textarea default最小高 | 80 | 80 | 80 |
| 导航菜单行 / 分组行 | 36 / 28 | 40 / 32 | 44 / 36 |

默认14px的body/label角色：较小12、默认14、较大16；默认12px的body-small/label-small：12/12/14。不同组件使用不同文字角色，不能靠统一覆盖font-size实现文字偏好。高度稳定不代表所有内部留白稳定；尤其NativeSelect右侧space-xl与面板内距都会随密度变化。

## 5. 没有统一 default API 的常用组件

这些组件也必须检查尺寸，但不能在引用处机械补 `size="default"`。表内为DS基线；不是指示产品另造样式。

| 组件 / 当前直接引用 | 实际尺寸、文字、留白 | 当前消费注意点 |
| --- | --- | --- |
| Checkbox / 3 | 可见16×16、勾形12；无size | 伪元素固定外扩4px，目标24×24，不随密度改变，可见框不是完整命中区 |
| ShellIconButton / 16 | 外32×32，内图标默认16 | Launcher外32内24；Logo/AI/avatar外内32为既定特殊契约；素材适配另有产品CSS |
| ShellScopeButton / 2 | 组织切换触发器，非通用size API | 产品外高32；简称label14，工作区body-small12/弱色；面板显示全称 |
| ShellSearchBox / 1 | Header专用搜索控件 | 核对搜索容器、输入与响应式展开；不能当独立Input档位统计 |
| ShellPanelContent / 3 | 默认宽320；四周16；段间16 | 组织面板适配可用宽度；Launcher布局/渐变/留白由产品组合，不能声称DS自带完整Launcher |
| ShellPanelRow / 8 | 单行高32，左右10，列gap16，前导图标16 | 有描述时auto高、上下8；标题label14，说明body-small12 |
| ShellPanelHeader / 2 | 身份标识块48、图标24 | 头部身份与行内图标属不同尺度；不能跟随普通Icon统一 |
| ShellPreferencePanel / 1 | preference分段外高32、内距2；选项左右8、label-small12 | 与普通SegmentedControl default的label14不同，是DS专用变体 |
| ShellSidebarFrame/Nav / 各1 | 默认菜单40、分组32；外内距8/4，底安全区80 | 紧凑菜单36、宽松44；无通用size=default；保持DS布局/字体/状态 |
| Card / 19 | 无固定高；根gap32、上下32；Header/Content左右32；Header内部gap4 | 标题heading-3 14/600、说明body-small12；surface是表面语义，不是尺寸；产品class需另审 |
| ViewHeader / 本地入口4、DesignViewHeader1 | 无固定高；默认heading-1 18/600、图标48、gap32、底留白24、文案gap10 | 本地ViewHeader是DS适配入口，不能全部计为原样DS |
| SectionHeader / 11 | level2：heading-2 16/600，图标32、gap16；level3：heading-3 14/600，图标24、gap10 | 有divider时底留白分别16/10；层级是语义，不是控件档位 |
| EmptyState / 1 | 横向24、纵向48、gap10；标识容器48/字形24；标题label14、说明body-small12 | action槽不预置按钮size，传入Button决定尺寸，省略即default |
| DataTable / 1 | 无整表size；body-small12；普通数据格左右16、上下16；表头上下10 | 首末业务列归零内距等由DS处理；固定列64；本地management-table.css仍有首列适配 |
| Stack / 9；Grid / 1 | 无控件size；gap xs/sm/md/lg映射空间xs/md/lg/xl，即8/16/24/32 | md不是16；无自动文字角色和外边距 |

Select/Popover/Collapsible等根节点是状态和组合容器，不给整件统一md几何；SelectItem等子件消费DS内部行样式。InputGroup、Tabs、Combobox当前没有直接引用，不纳入“已应用组件”统计。InlinePerson、原生门禁按钮、游戏按钮也不能算DS Avatar/Button。

## 6. 尚存的组件消费与CSS待审项

不把以下候选数当作已确认缺陷数，也不列已修正问题。这里保留尺寸API统计覆盖不到的地方，避免“所有引用md”造成虚假的完成感。

| 当前剩余项 | 数量/位置 | 问题与下一步 |
| --- | --- | --- |
| 原生交互与表格 | **26处**：button12、select10、input2、textarea1、table1 | 不具备DS size API，不能声称默认default；见下面分布 |
| 门禁原生按钮 | entry-card、product-gate各1 | 既有门禁48px例外可保留；需独立核对其字体、留白、状态，不能因外高48就算DS Button xl |
| 演示页原生表单 | agent/live 1个select；agent 2个select+1个input；agent/workspace 3个select+1个input；business 2个select+1个textarea；gate 2个select | 共13处，模板示例仍会被复制；优先对齐DS Input/NativeSelect/Textarea，之后再讨论尺寸例外 |
| AssistantPanel会话菜单 | 1处原生button+自建菜单/消息列表 | DS组件只覆盖局部；核对菜单、焦点、列表和固定字号 |
| 独立游戏 | play/deck/panels 5个button；play/page 4个button | 游戏视觉是明确例外，不与普通业务控件混合迁移 |
| 权益说明表 | entitlement-matrix 1个table | 静态说明表可保留语义；需区分管理DataTable与说明表用途 |
| 业务卡片 | RecentWorkCard、WatchCard | 卡片本体仍为原生article，本地CSS决定背景、描边、部分字号与间距；不能因内部有Icon/StatusBadge就计成DS Card |
| 布局、抽屉、行内身份 | WorkspaceRegions/RegionDrawer、InlinePerson | 布局/数据fallback可产品持有；抽屉表面、标题与焦点，以及头像外观须对照DS能力 |
| 产品Header与素材 | 登录后G1-G9、品牌锁定、AI素材、avatar适配 | 分组16/组内8/actions4、导航24和14px粗体、特殊图形32有用户契约；这些是明确适配，不是整件原样DS |
| CSS其他视觉待审 | 背景、描边、阴影、布局等产品自定义仍存在 | 字体数值/流式字号已收敛到发布DS token；不代表其他视觉属性已全部DS化 |

原生控件、自建结构、DS带class消费必须分别审查。原生HTML不是天然违规；改变DS的通用字体、尺寸、留白和交互才是重点。80px页面安全区、视口底部提示、游戏舞台等已有用途依据，不能为了追求“全DS”删掉。

## 7. 复核与更新方式

- 重新扫描：`node output/audit-ds-usage.cjs`。明细：`output/ds-usage-inventory.json`；扫描脚本与产物是本地辅助工具，不是正式CI守卫。
- 扫描得到58个DS入口JSX名称、285处引用，含本地适配入口；不能据此计算“纯DS覆盖率”。
- F06已迁移Button默认名、两处StatusBadge角标及28处失效字体角色；Textarea移除旧row令牌最小高度覆盖。源码核对不替代实际浏览器尺寸验收。
- 后续变更UI时按51号文档执行结构、负向、浏览器及新鲜度门禁；实际改完且验收通过的项目从本文移除，不累积历史完成清单。

全字体token专项（owner，2026-11-30）：14份CSS共346条字体相关声明，非DS token/非继承声明为0；11份CSS替换180条旧声明，移除本地sans/mono字体栈，Canvas两处改为初始化DS字体缓存。Canvas场景坐标刻度独立于普通文字偏好，UI工具/面板不豁免。详见58号记录。
