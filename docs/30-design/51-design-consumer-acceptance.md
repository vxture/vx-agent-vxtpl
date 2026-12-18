# DS消费的可执行验收

权威：[平台061标准](D:/MyWebSite/vxture/vxture-platform/docs/10-standards/061-design-system-consumer-acceptance.md)。参考是用户确认的Jadera面板和Console导航；预期不是从vxtpl当前页面自动生成。

## 使用

```powershell
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm check:design
pnpm check:design:evidence
```

完整命令启动临时端口和隔离`.next-design-check`缓存的本地开发服务，结束时关闭该服务，不影响已有预览。CI安装Chromium及系统依赖后运行同一命令。默认使用Playwright Chromium；可显式设置DESIGN_BROWSER_CHANNEL=msedge使用已安装Edge，报告会记录浏览器版本。

已有本地预览可执行`pnpm check:design --base-url http://localhost:4000`，只允许本机HTTP地址。此模式用于快速诊断；CI与最终完整验收使用默认自启动模式。`pnpm check:design:static`只做结构及检查器自检，不能代替完整验收。

## 阻断项

| 检查 | 执行机制 |
| --- | --- |
| 标准组合 | TypeScript AST解析实际函数内的DS组件，限制额外className/inline style，配置页只能消费共享导航适配器 |
| 标准内容与fallback | 必需资源/操作条目不得删除或按数据缺失隐藏；缺数据不制造成功；组织简称、全称独立；用户标题保留未知状态与联系行 |
| 原生偏好与目的地 | DS locales语言元信息、内容宽度原生接口、账号中心路径、切换用户与退出动作 |
| 禁止CSS覆盖 | PostCSS扫描全部应用CSS；受保护面板只允许宽度/可用高度适配，导航不得覆盖字体/背景/边距/边框 |
| 实际渲染 | 桌面1579×893、窄屏360×640；本地无身份、完整身份、部分身份；必需条目、链接、主题/密度/字号/宽度/语言操作、焦点返回、导航收放、员工门禁 |
| DS对照 | 从实际安装DS独立渲染参考资源行，比较字体栈/字号/字重/行高/padding/gap；另检查14px/500/20px基线避免双方无样式仍误通过 |
| 检查器有效性 | 虚拟修改源码破坏条目/原生接口/目的地/导航/门禁/CSS/CI依赖；浏览器注入坏字体、删除资源和CN标记，都必须被断言捕获 |
| 证据时效 | 源码、契约、检查器、锁文件摘要；截图哈希；任一输入变更后旧报告失效 |

CI `design-checks`失败会使既有`quality-gate`失败，五个必需检查名不变；报告和截图通过design-acceptance制品保存，即使失败也保存失败报告。

## 证据与边界

`output/design/report.json`记录通过/失败、契约与DS版本、输入摘要、运行场景、逐项结果与失败栈。每次截图进入独立run目录，避免读取上次成功截图。`pnpm check:design:evidence`核对当前文件与截图完整性，不能拿旧报告冒充新验收。

这些检查覆盖当前两次事故的已知机制，不保证任意新设计问题都自动发现；新增模式必须扩充契约和失败样本。截图保留供人工复核，不宣称像素级视觉一致。模拟身份和资源未接入状态不构成真实SSO、跨账号、权限或配额验收。Figma和HTML离线稿尚未纳入本检查，不宣称它们已通过代码门槛。

禁止为了让当前实现通过而删除断言、改写预期、提高容差或添加跳过。契约/检查器修改必须说明所依据的权威标准或用户确认；依赖升级触发契约版本核对和全部验收。

Launcher尺寸补漏（2026-11-29）：检查直接核对既有48号Header契约的外32px/内24px；桌面、窄屏分别测量默认、hover、focus、展开状态。局部CSS不得覆盖Launcher外框尺寸；图标通过DS iconClassName原生接口指定size-icon-lg。检查器已对旧实现实际失败：24 !== 32；另保留24px外框运行时注入失败样本。

审计回归补齐（2026-11-29）：DS060–065阻断旧字体角色、未分层标题排版、恢复门禁写死locale、画布局部dark和tenant fallback冲突；从实际发布DS CSS导入图解析变量定义，未知且无fallback的引用失败。桌面/窄屏均增加运营标题角色测量、画布portal主题及退出恢复、中文/英文恢复门禁、已准入Chat的80px底部留白检查；使用拦截API的展示fixture，不向真实平台提交调用。


DS16消费迁移（owner，2026-11-30）：依据平台060和设计包16.0.0的02/03/04规范，契约显式升级到16.0.0，Header32px约定保持。DS069阻断首页Hero使用工具栏档，DS070阻断Hero控件高度/内边距/字体覆盖；两项各有源码变异失败样本。浏览器增加每个窗口下三密度×三字号，实测两按钮48px和文字14/16/18px，检查无水平溢出，注入24px错误高度须失败；新增hero-controls截图进入证据摘要。不得提高容差或删除既有面板/导航/门禁检查来接受升级。


Owner批准的操作尺寸收敛（2026-11-30）：DS069只针对Hero内Button保留xl；DS071约束非Hero首页操作和Agent普通操作md、复制sm、回执关闭icon-md及真实聊天发送md。新增普通首页/复制/Composer/关闭/发送五个反向用例。移除业务标题操作强制高度与回执按钮字号覆盖，标准档位由组件负责；不改Header特殊入口或门禁48px。专项实测记录output/action-sizes-report.json；完整接受仍要求check:design与evidence通过。

DS17迁移（owner批准F00-F06，2026-11-30）：依据平台061新增授权记录，普通Button改default、方形入口icon-default；Icon显式md与布局gap不改。DS17大正文三档14/16/16，首页xl高度仍48px，仅按已批准族边界更新字体预期；保留所有尺寸/溢出断言和负向用例。契约revision升级2026-11-30.2，依赖17.0.0须重新执行完整设计验收。

DS072/073防回退：DS17迁移后，全部产品Button引用禁止重新使用md/icon-md兼容名，TSX禁止重新引入已退役text-body-md/sm/lg、text-title-*和text-label-md/sm。各有负向源码样本；不会禁用Icon独立md或布局gap=md。

全字体token规则（owner，2026-11-30，平台060）：DS074扫描全部CSS字体族/字号/字重/行高/字距及font简写，只接受发布DS排版token或继承，不接受本地别名、数字fallback、vw/clamp和自建字体栈。DS075阻断JSX内联排版及任意字体工具类，DS076要求Canvas读取DS计算字体。新增11项负向样本。Hero默认说明16px、桌面display-sm48px/窄屏display-xs30px，并验证三密度×三字号。继承关键词、字体样式和tabular-nums等排版行为不新建数字token。

Canvas边界（owner纠正）：DS076允许游戏场景专用、初始化解析的DS字体缓存；新增破坏缓存来源的负向样本。场景按坐标/DPR缩放，24/10px原子刻度不跟普通文字偏好移动；画布页面工具栏/面板仍受DS074/075约束。

集合卡片规则（owner，2026-11-30，平台060）：默认网格24px、内距24px、信息组16px；DS077及三项负向样本固定共享token配方，浏览器在首页/我的工作真实展示样本测量并注入8px坏网格验证失败，四张桌面/窄屏卡片截图纳入时效证据。契约revision=2026-11-30.4。

门禁DS078（owner，2026-11-30）：公开入口复用EntryCard，不维护第二份卡片结构；独立门禁/聊天恢复共用entry-policy，状态提示、套件插图和已核验身份槽位不得删除。三个负向样本覆盖流程分叉、插图移除、状态提示泛化。开发预览/system/frameworks/gate可切换全部状态及覆盖层；仅展示，不授权。


400px修订（owner，2026-11-30）：门禁全系列最大外宽400px；桌面padding40px、内部min-height480px，小屏padding32px 24px、内部min-height440px；恢复层同宽且受视口安全区限制。此前仅结构检查通过不代表HTML比例已还原，本次新增真实浏览器几何断言与408px错误宽度注入。HTML源和镜像同步，原稿插图不占文档流，身份区横向左对齐、操作组靠下、状态提示实线分隔。
