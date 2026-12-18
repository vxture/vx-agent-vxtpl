# 智能体模板装配与适配器

更新：2026-11-29。入口为 `portals/app/app/framework/agent-framework.ts`。
本模块属于产品模板；基础控件和 token 仍由 DS 提供。

## 1. 配置入口

| 配置 | 来源 | 替换原则 |
| --- | --- | --- |
| 品牌、产品编码 | `portals/packages/shared/src/brand.ts` | 沿用现有复制/改名机制 |
| 路由、默认首页 | `product-experience.ts`、`portals/app/product.config.json` | 真实目的地，路由仍独立鉴权 |
| Launcher | `product-launcher-model.ts` | 产品提供授权后的目录，不从显示状态推断权限 |
| 对话文案 | `agent-config.ts` 的 `AgentConversationConfig` | 主区与侧栏消费同一配置类型 |
| 资源、上下文、动作 | `WorkspaceRegionsFrame` 和受控组件 props | 产品提供内容与事件，公共组件不依赖领域名词 |
| 身份与执行 | 产品适配层 | 不进入 DS，不用 UI 状态推断服务结果 |

`agentAssemblyExamples` 用 Workspace/Records 两套配置装配同一页面，
位于 `/system/frameworks/agent/workspace`。选择 Main/Assistant 可把同一会话移入侧栏。
这是本地交互验证，不是 CoSpace/Yucer 接入证明；两产品验证属于 DF-07。

## 2. 会话所有权

`createAgentSessionStore()` 是不依赖路由的内存存储；
`useAgentSession()` 用 `useSyncExternalStore` 订阅稳定快照。
`AgentSessionProvider` 挂在路由布局之上，关闭面板、dock/drawer 切换、Next 客户端导航不清除会话。
刷新、页面离开和会话撤销事件清除内存；没有 localStorage、跨标签或跨登录恢复。
产品若引入持久化，必须另定义授权、加密、保留期限和清除规则。

存储键包含 actor/workspace/context/conversation；显示范围变化不能读取另一键的内容。
产品发现权限失效时调用 `clear()`；该方法也使未完成请求的本地 ticket 失效。
ticket 只是客户端并发锁，不是服务版本、幂等标识或执行回执。
完成派发时只有草稿仍等于原提交值才清空，保留用户等待期间的新编辑。

## 3. 外壳边界

`workspace-regions-frame.tsx` 不依赖 Next、session 或服务客户端；
它使用容器实际宽度决定 dock/drawer，保持主区节点稳定。
窄屏使用原生 modal dialog，提供输入隔离、Esc、焦点约束和关闭后的焦点恢复。
`workspace-regions.tsx` 是 Next 适配层，通过 `navigationKey` 在导航时关闭抽屉。
状态必须放在上述持久存储或页面 owner 中，不放在可能卸载的面板内部。

## 4. 现有聊天协议

`chat/agent-adapter.ts` 消费既有 `readChatContext()` 和 `requestChatTurn()`。
host 提供服务端确认的 actor/workspace/scopeKey；适配器不从展示文案推导身份。
每次用户明确发送前重读上下文，服务端 POST 仍独立校验范围、权限和模型授权。
切换范围后迟到的回复和来源不进入当前界面；401/403/409 清除会话并请求 host 重新获取权限。
`readContext()` 是只读恢复入口，绝不调用发送。

| 能力 | 现有协议支持 | 模板行为 |
| --- | --- | --- |
| 普通模型回复 | 支持 | 展示服务返回正文，记录 atlas/mock 来源 |
| 请求/任务标识 | 可选字段 | 缺失则显示未报告，不生成替代证据 |
| Runos 技能结果 | 既有 `SkillOutcome` | 保留状态、callId、operation/version；不把 version 当作事件修订号 |
| 单调执行回执 | 无已确认接口 | 不构造 `AgentRunReceipt.revision` |
| 状态查询、取消 | 无已确认接口 | 不展示可调用的服务动作，不把停止等待当作取消 |
| 操作确认 | 无已确认接口 | 保留受控 UI；不虚构确认服务 |
| 产物 URL | 无统一接口 | 产品验证链接和授权后再传入产物组件 |

`/system/frameworks/agent/live` 只在服务端获得 ready 会话后接入；
模型目录不是 live 时禁止发送。开发验证路由在 production/beta 下返回 404。
该路由本身不提供账户或绕过授权。

## 5. 没有外部环境时如何测试

运行 `pnpm exec tsx --test app/chat/agent-http.test.ts`（工作目录 `portals/app`）。
用实际客户端、实际 `/api/chat` GET/POST 和会话存储贯通；只在传输边界拦截请求，
禁止外部网络。离线 resolver 明确报告 mock；生产阶段拒绝配置缺失回退。
另有真实路由的 Atlas/Runos 传输夹具测试，验证授权目录、请求字段和错误证据。

这组证据证明产品协议接线和拒绝路径，不能证明在线 SSO、平台基础设施、真实配额或工具效果。
线上验收可在以后有可用测试空间时运行 `live` 入口并记录真实标识；不需要为本地测试创建平台后门。

## 6. 受控组件注意事项

确认绑定主体、空间、操作及版本和到期时间；过期自动撤除按钮，点击时再次检查墙上时间。
派发成功保持 submitting 锁，直到 host 返回明确决定；派发 Promise 不等于 approved。
范围不符时上下文、产物、确认不展示旧元数据。
来源 URL 只允许无凭据的 HTTP(S) 或站内路径，过滤脚本、协议相对、反斜杠和控制字符。
这些过滤是显示边界，资源路由必须另做授权。

恢复组件只发出用户事件，处理重复点击和拒绝 Promise；失败显示可读反馈，不自动重试写入。
消息按纯文本渲染，工具结果、正文与引用分开，不渲染模型提供的 HTML 或内部思维链。

## 7. DS 消费与补丁

固定 DS 12.17.0，间接 UI 9.11.0 / tokens 3.3.0。
`patches/@vxture__design-ui@9.11.0.patch` 修复移动输入 Small 模式低于16px及 Banner 说明对比度。
`patches/@vxture__design-tokens@3.3.0.patch` 修复浅色次要文字及深色意图/链接文字对比度。
对应修复已写入 DS 源码；补丁由 pnpm 锁文件校验，在干净安装与 Linux 构建中验证。
DS 发布包含这些修复的新版本后，先验证再移除补丁，不直接编辑 node_modules 或改用 latest。
