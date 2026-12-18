# 通用智能体设计框架

状态：设计与契约草稿，2026-11-28。未发布 DS，未替换现有聊天执行链路。

2026-11-29实施更新：六类受控UI、会话存储、可配置组合和聊天适配器已有实现，
DS消费已升级12.17.0并携带可追踪修复。最新事实、验证和待放行项见
[DF验收记录](45-agent-framework-acceptance.md)，装配方式见
[适配器指南](../40-implementation/35-agent-framework-adapters.md)。下文保留设计基线和分层依据。

## 1. 权威与分层

平台权威：`D:/MyWebSite/vxture/vxture-platform/docs/10-standards/060-design-system.md` 第 13 节。
DS 对外镜像：`packages/design-system/docs/03-patterns-guide.md` 第 10 节。
视觉值由 DS token 管线产生，Figma 与应用消费；不另建智能体颜色、字号或尺寸体系。

| 层 | 负责 | 不负责 |
| --- | --- | --- |
| DS | Button、Textarea、StatusBadge、Banner、Dialog/Drawer、布局、语义 token | 模型选择、领域权限、执行服务、用量计算 |
| 通用交互 | 消息角色、输入、回执、确认、上下文、产物、恢复及其展示契约 | 网络请求、自动重试、服务端鉴权 |
| 页面框架 | 五类外壳、主内容与助手组合、窄屏抽屉和焦点规则 | 产品领域信息架构 |
| 产品适配 | 已验证服务状态、身份/空间、授权资源、数据持久化、实际操作 | 复制控件和 token |

DS 源码已于 2026-08-18 迁出旧 AI 业务组件；本框架不恢复该目录。
Figma DS 文件内的 `09 · Agent Framework · Draft` 是共享设计研究区，
并不意味着其中每个组合已成为 DS npm API。无业务共用件须按已有跨产品实据逐件收录。

## 2. 可复用对象与状态

| 对象 | 状态/角色 | 关键规则 |
| --- | --- | --- |
| Message | user / assistant / tool / system | 工具回执与助手结论分开；来源可追溯；不展示内部思维链 |
| Composer | empty / draft / sending / failed / blocked | IME 不误发；失败留草稿；停止生成与取消任务是不同操作 |
| RunReceipt | queued / running / awaiting-confirmation / cancelling / succeeded / partial / failed / cancelled / outcome-unknown | 终态需证据；缺回执先查询；取消请求不承诺撤回 |
| ActionConfirmation | pending / submitting / approved / rejected / expired | 绑定主体、空间、上下文与操作版本；同意不等于执行成功 |
| ContextSummary | current / changed / stale | 切换范围隔离旧响应；只引用已授权资源 |
| ArtifactReference | draft / processing / ready / partial / unavailable | 类型、来源、版本可查；可用状态才提供实际入口 |
| Recovery | 会话失效 / 服务不可用 / 权限拒绝 / 范围变化 | 复用 Banner，动作明确；恢复不自动重放写入 |

输入、消息生成、工具调用、长任务、确认和产物分别计状态；不共享一个全局 loading。
未知总量不画假进度；部分完成展示已保留结果和未完成项。

## 3. 页面组合

| 组合 | 主要用途 | 布局约束 |
| --- | --- | --- |
| 首页 | 入口、最近任务、待处理 | 沿用工作身份与范围；无会话时说明能力和数据边界 |
| 业务工作台 | 对话与任务协作 | 左任务/历史，中消息/回执/确认/输入，右上下文/来源/产物 |
| 全屏画布 | 编辑成果 | 画布是主内容；助手开合不销毁成果或草稿 |
| 右侧助手 | 当前页面上下文协作 | 复用同一会话模型；420/560 由现有壳负责，不能另造身份导航 |
| 门禁 | 登录、空间、订阅与配置恢复 | 区分访问拒绝和服务故障，不将所有异常送回登录 |
| 管理 | 会话、任务、资源与审计列表 | 复用列表三态、筛选、行操作，领域列由产品提供 |
| 窄屏 | 单列连续工作 | 输入、状态与确认始终可达；任务与上下文分别进入抽屉，同一时刻只开一个 |

上下文、产物可折叠但不能吞掉待确认动作。消息区域独立滚动；新消息不强制拉走正在阅读历史的用户。
关闭助手不清空会话。跨 dock/drawer 重新挂载时草稿与任务订阅由壳外状态保存。

## 4. 代码契约

`portals/app/app/framework/agent-interaction-model.ts` 无 React、Next、浏览器和网络依赖，
可被 Next/Vite 的适配器消费。当前是模板内模块，尚未发布独立包。

- `acceptAgentRunReceipt` 校验当前范围、任务标识、单调版本与终态证据；旧事件不能覆盖当前任务。
- `getAgentRunDisplayState` 将连接不确定性与最后服务回执分开；恢复可显示原回执，不篡改服务版本。
- `isAgentConfirmationCurrent` 只判断前端绑定和有效期，不能证明服务端授权。
- `agentDraftKey` 按主体/空间/上下文/会话隔离草稿；不在 key 中放凭据。
- `AgentArtifact` 通过联合类型要求 ready/partial 提供实际入口。URL 与访问权限仍由适配器验证。

`agent-run-receipt.tsx` 是首个受控 UI 组合，复用已安装的 DS Card、Stack、StatusBadge 和 Button。
状态文案由调用方完整传入，动作只产生绑定范围、任务和回执版本的事件；无查询、重试或自动执行副作用。
断连时使用明确的不确定结果文案，避免继续展示旧进度。状态由独立 polite live region 播报。
已有服务确认的终态不会仅因连接中断变成失败；取消中和结果待核验仅提供查询事件。
该 UI 已通过服务端渲染语义测试，浏览器视觉、焦点和事件运行验收尚未完成。

适配器须先验证服务负载，不能把原始 JSON 强制断言为这些 TypeScript 类型。
已有 Runos/Atlas 协议保持独立；适配器不能伪造平台未返回的服务版本或终态证据。
只有文本回复时可以展示助手消息，不能据此生成外部操作成功回执。

## 5. Figma 对照

设计文件：[Vxture DS · Agent Framework](https://www.figma.com/design/Fxrb8llzofI9MuNqQvTSEJ?node-id=3507-24)。
五类外壳：[Vxtpl Product Template](https://www.figma.com/design/2dlR42seWXdkTOrbqOJqNj)。
机器可读对照见 `41-agent-framework.contract.json`。

| Figma 主组件 | 节点 | 本轮验证 |
| --- | --- | --- |
| Agent/RunReceipt | 3509:736 | 九态，结构与截图 |
| Agent/Composer | 3511:149 | 五态，结构与截图 |
| Agent/ActionConfirmation | 3512:178 | 五态，结构与截图 |
| Agent/Message | 3513:153 | 四角色，结构与截图 |
| Agent/ArtifactReference | 3516:216 | 五态，结构与截图 |
| Agent/ContextSummary | 3517:218 | 三态，结构与截图 |
| Agent/Recovery · Patterns | 3518:243 | 复用 DS Banner，四种恢复情境 |
| 桌面三栏 / 深色 | 3519:223 / 3521:541 | 1440px，实例组合与变量模式 |
| 助手 360 / 420 / 560 / 768 | 3521:393 / 3521:305 / 3521:467 / 3524:622 | 各宽度截图已目视检查 |
| 移动上下文 / 任务 | 3524:564 / 3524:599 | 与 360 助手有双向点击导航；不模拟执行成功 |
| 长文案检查 | 3524:637 | 360px，长正文与多行任务标题 |
| 画布说明 | 3526:723 | 分层、源码、关键状态与待验项目 |

组件属性有意保持受控；文案与产品术语为演示覆盖，不成为默认业务内容。
Code Connect 只能映射真实 UI 实现；本轮模型代码不冒充组件实现。
Figma 变体组的 TEXT 属性默认值在组内共用。组合实例必须明确设置 Speaker/Body 等内容属性，
不能把切换 Role 当成自动替换正文；已修正工作台与助手中发现的错误默认内容。

Figma 仍用旧 body/label/body-small 排版角色，代码采用 body-md/body-sm 等新角色。
当前 DS Textarea 已有 `text-body-lg md:text-body-md`，默认移动字号 16px；Figma 样本尚未表达这条响应规则。
不得通过将整页切为 Large 字号模式代替移动输入角色，也不能为了对齐截图降低代码端输入字号。
下一步应按代码 token 管线补齐 Figma 对应角色，再核对深浅色和字号偏好；本轮未全局覆盖旧 DS 排版。

2026-11-29 增量：已在既有 vx-Typography 集合补充 `body/lg/fontSize`（3546:24）和
`body/lg/lineHeight`（3546:25），来源为 DS typography-policy，字号 Small/Default/Large 为 14/16/18，
拉丁行高为 20/24/28；字号引用既有 primitive，范围与 WEB syntax 已配置。
360/420/560 助手及长文案输入实例已绑定，默认 16px/24px，经属性实测与截图复核。
768px 及桌面仍为 body-md。未改全页字号模式。其余旧角色、CJK 行高轴与小号模式的移动输入下限仍需统一迁移和验收。

## 6. 开发交付规则

每次实现前依次确认：所在外壳、对象状态、组件归属、DS API/版本、服务状态来源。
变更先修权威规范，再改镜像和机器契约；状态增删必须同时更新契约、Figma 和测试。
消费 DS 必须锁定经过验证的版本组合，禁止使用 latest 代表已兼容。

| 验收 | 通过条件 | 当前证据 |
| --- | --- | --- |
| 状态语义 | 重复/乱序/旧范围事件不污染新界面 | 模型与设计对账 9 项通过 |
| 类型 | 模板 TypeScript 无错误 | `pnpm exec tsc --noEmit --pretty false` 通过 |
| 视觉 | Auto Layout、DS 实例与变量、长文案无溢出 | 状态组件与组合页截图已检查；抽查根布局无溢出、无未绑定实色填充 |
| 主题/窄屏 | 深浅色，360/768，420/560 助手 | Figma 组合截图通过；完整排版与移动输入字号未对齐 |
| 交互 | IME、Esc、焦点返回、读屏、滚动、草稿保留 | 6 项既有键盘、9 项模型/设计、4 项回执 UI 语义测试通过；浏览器运行验收待完成 |
| 真实链路 | 真实回执与 URL、断连恢复、确认失效 | 适配器待接入 |
| 跨产品 | CoSpace/Yucer 各一代表场景验证 | 待完成 |
| 发布 | 版本、升级说明、Code Connect、可重建模板 | 待完成 |

完整框架的放行要求上述项目全部有证据。当前为可审阅的设计与交互契约基础，不能按完整发布交付。

验证命令：在 `portals/app` 运行
`pnpm exec tsx --test app/framework/agent-run-receipt.test.ts app/framework/agent-interaction-model.test.ts app/chat/chat-keyboard.test.ts`，19/19 通过；
`pnpm exec tsc --noEmit --pretty false` 通过。仓库文档编号检查通过。
未运行全量生产构建，未发布、提交或部署。

## 7. 2026-11-29 输入组合实现

新增 `agent-composer.tsx`，保持受控值和状态，复用 DS Textarea、Button、Card、Stack，
通过 `chat-keyboard.ts` 复用 IME / Enter 规则。产品传入文案、当前范围和会话，
onSend 仅派发带范围的草稿，不自动清空，不把派发成功当作任务成功。
同一挂载范围内，派发 Promise 未完成时使用同步锁拦截重复提交；发送中只提供停止生成动作。
产品适配器仍须按范围持有真实 sending 状态和幂等标识，不能依赖局部锁代替服务端幂等。
范围切换重置局部派发反馈，旧 Promise 完成不更新已卸载的输入实例；草稿由上层按范围保存。

验证页：`/system/frameworks/agent`，位于既有开发阶段门禁下，部署环境不可访问。
这只是交互验证夹具，不执行真实模型或工具。可检查空输入、失败、blocked、sending、延迟派发与空间切换。

验证结果：

- 4 项新增输入组件测试通过；与模型、回执、Launcher、键盘测试共 27 项通过。
- TypeScript 检查通过。
- 360px 浏览器实测 Textarea 16px；连续 Enter 仅派发一次，草稿未清空。
- 拒绝派发显示失败且保留草稿；A/B 空间独立草稿可恢复，切换不自动派发。
- Shift+Enter 换行；合成 IME Enter 事件不增加派发计数。真实操作系统输入法组合仍需人工设备验收。

Figma Composer 描述及机器契约已关联真实组件源码。当前仍待：其他受控 UI、完整排版迁移、
真实服务适配、读屏/焦点运行验收、跨产品验证与 Code Connect。Logo 当前第四版已单独导出，不再占用框架实施范围。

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
