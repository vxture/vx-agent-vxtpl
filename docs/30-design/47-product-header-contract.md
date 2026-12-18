# 产品 Header 分组与身份呈现

## 登录后 Header 强制契约（2026-11-29）

这是用户明确确认的完整Header分组，覆盖首页工作区、业务、管理、助手和可见的画布Header。旧稿将右侧工具单独编号G1–G4的描述已废止，不能继续作为实现依据。

| 组 | 内容 | 组内间距 |
| --- | --- | --- |
| G1 | Launcher，外32px、图标24px | 8px |
| G2 | Logo + Name + Tier | 8px |
| G3 | 竖分隔线 `|` | 单一元素 |
| G4 | Tenant button（租户/工作空间按钮） | 8px |
| G5 | Menu（产品菜单） | 24px |
| G6 | Search box（搜索框） | 8px |
| G7 | AI button（助手入口） | 8px |
| G8 | Action button group（操作按钮组） | **4px** |
| G9 | Avatar（头像/账号菜单） | 8px |

**组间严格16px；普通组内部8px；G8内部4px。** G5菜单容器左右padding各24px，菜单项之间gap为24px，字体14px、700字重；菜单项自身不重复增加水平padding。柔性剩余空间可以用于菜单与工具之间的伸展，不改变相邻固定组的间距定义。

**这些业务页面均是登录后的页面。Header永远没有登录按钮或登录链接。** 登录、重新登录和会话恢复均由门禁页面或门禁恢复层负责；不能因为身份读取暂未完成、失败或无会话，就在Header插入登录。
开发框架预览用隔离的展示身份显示租户和头像，该身份不发送令牌、不授予API权限，也不能用于生产鉴权。
窄屏按优先级收起文字/菜单，搜索可用图标展开；必要时换行，不把16/8/4px压小。公开页/门禁采用公开Header变体，也不得在Header增加登录入口，登录动作位于正文门禁。

实现：`product-chrome.tsx`、`canvas-workspace.tsx`、`session-control.tsx`；模板Header以`data-header-group="1"`至`"9"`标识。设计主组件：Figma `2dlR42seWXdkTOrbqOJqNj` / `13:79`。机器契约见`48-product-header.contract.json`（模板仓路径为`docs/30-design/`）。

G2 补充：Logo 为32×32px；登录后产品名称参照CoSpace，为18px/24px、600字重、foreground颜色；品牌链接在默认、悬停、聚焦、已访问状态均无下划线。G2包含档位标签，使用DS StatusBadge xs：FREE / STARTER / PRO / BIZ / ENT；值来自当前工作空间C2授权，未知时隐藏，不推断为FREE。公开首页保留自身Header内容和公开品牌排版；各页面菜单和工具不因共享部件而被替换。G4按钮只显示组织简称，不拼接工作空间；组织简称缺失时使用中性“组织”，不回退全称、不截字；面板保留全称及缺失状态。面板复用DS ShellPanelContent/Header/Section/Row，仅适配宽度；按钮悬停与展开不增宽，不推动相邻组。

G5菜单修订（2026-11-29）：容器左右padding各24px，内部gap24px，菜单文字14px、700字重。此条覆盖此前G5内部8px及容器padding为0的规定；组间16px不变，各页面保留自己的菜单内容。

G6焦点契约：使用DS ShellSearchBox自身的focus-within外框焦点环。应用全局焦点兜底必须放在CSS base层，使用ring语义变量，不得以未分层的:focus-visible覆盖DS输入框outline-none，造成两层激活；键盘焦点仍须可见。

Header特殊入口尺寸（2026-11-29）：Logo图形、AI图形、Avatar统一使用DS icon-xl：外32px、内容32px、padding为0，不另包缩小图形的内盒。三者保持品牌链接/AI操作/账号弹层的原有交互语义，不合并成万能组件。普通工具按钮、Launcher等保留各自内外尺寸（Launcher外32/内24）。当前使用DS15.14.0；仅对该发布版仍缺少的32px身份入口和稳定范围按钮尺寸保留具名适配，不覆盖面板排版。

AI素材（2026-11-29）：Header G7使用Console同源ai-agent-icon-32.gif（SHA256 560d10c83c58e845acf661268065b72396d1611958f2ffdb9ae367615466314c），内部静态场景使用对应PNG；减少动态效果偏好时Header自动切PNG。统一ProductAiMark，32px外框/32px素材。素材历史上已迁出DS包，由应用承载标准源文件，不假设当前DS npm包导出GIF。

面板升级（2026-11-29）：vxtpl已精确升级@vxture/design-system到15.14.0，连带design-ui12.11.0、tokens4.1.0。移除旧9.11.0/3.3.0补丁绑定。范围面板使用DS图标型ShellPanelHeader（lead=icon）与工作空间/订阅行，不把组织画成人物头像；管理入口新标签打开。用户面板直接使用ShellUserMenu与新版ShellPreferencePanel原生contentWidth接口，不另拼偏好设置行；用户email/组织作为真实展示信息，无认证事实不造认证标签。退出动作使用danger。

## Jadera 对照修正（2026-11-29，覆盖上述面板条目描述）

- G4按钮使用组织简称，面板标题使用组织全称，两者不得混作一个展示字段。当前会话仅提供全称时，按钮显示中性“组织”，面板仍显示全称；不自行截字生成简称。开发展示身份明确提供简称和全称，不代表生产数据已经接通。
- 组织面板使用DS ShellPanelHeader（组织标识、全称、租户类型标签、工作空间）、资源分区（AI点数、存储容量）和入口分区（应用中心、组织信息、切换组织）。资源尚未接入时显示“对接中”，保留条目，不伪造余额或进度；订阅标签仍属于Header G2。
- 组织信息链接指向Console的语言路由 `/tenant`；组织切换暂指向Console `/workspaces`，在平台处理，不模拟本地切换。应用中心默认使用平台工作台 `https://ruyin.work`，可通过NEXT_PUBLIC_APP_CENTER_URL配置。
- 用户面板标题区保留姓名、状态和手机联系行。缺失显示“状态未知”“手机号待同步”；手机验证不等于实名认证，不据此点亮身份认证状态。
- ShellPreferencePanel传入产品支持的locales，由DS提供CN/US标记及原生语言名称，不以缺flag的localeOptions覆盖DS展示信息。账号中心指向Accounts `/account`，支持NEXT_PUBLIC_ACCOUNTS_URL；保留切换用户和危险色退出动作。
- 切换用户通过RP重新发起PKCE登录，明确使用OIDC `prompt=login`，不得使用静默SSO；返回原目的地门禁。部署未配置认证时显示既有门禁失败状态，不跳原始JSON错误页。当前没有真实身份服务联调证据，不将本地展示验收视为跨账号验收完成。
- 验收：实际浏览器检查标准条目、语言标记、账号中心目标及360×640窄屏，两块面板均不越界；组织按钮悬停/展开保持宽度。不得再以升级版本和组件导入代替内容、状态及交互验收。

审计修复（2026-11-29）：48号机器契约tenant.fallback已同步为neutral-organization-label。字体消费迁至DS15的body/body-small、label/label-small、heading-1/2/3、display-xs角色；通用标题兜底只置于base层，不覆盖DS排版。画布在挂载期间临时将根渲染主题置为dark，使body门户弹层共享主题；不写偏好存储，退出画布恢复DS解析的用户主题。

G4最新修订（owner，2026-11-29）：Header显示“公司简称 · 工作区名称”。简称使用DS text-label/text-foreground；工作区与间隔点使用text-body-small/font-normal/text-muted-foreground，同排gap-xs。面板继续组织全称。缺失值保留组织/工作空间待同步；长名截断，hover/open不扩宽。本条覆盖前文“不拼接工作空间”的旧约定。


DS16迁移（2026-11-30，平台060与DS包内规范）：产品升级到16.0.0后，交互md=32px、xl=48px；Header所有固定32px入口继续32px，不因xl改名而放大。StatusBadge的xs保留16px独立注记尺寸。面板行保持DS32px和既有排版，偏好切换仍走原生接口。Launcher外32/内24不变，必须实测所有状态。


2026-11-30 owner预览调整：G2产品名称预览18px，使用DS品牌字体--vx-font-brand及--vx-text-lg/配套行高28px；共享工作区、业务、管理与画布Header一致生效。Logo仍32px，品牌与档位间距仍8px。
