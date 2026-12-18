# 标准检查审计：2026-11-29

本次只审计，未修改产品实现。现有`pnpm check:design`及`pnpm check:design:evidence`通过，但扩展审计发现5项未被现有检查拦截的问题。因此整体结论是“发现问题”，不是“全部合规”。

## 覆盖与证据

- 完整机制：24项静态与自检、10项既有回归、9组浏览器验收通过。
- 扩展：9个桌面页面加5个窄屏页面，共14组；HTTP均200，无页面JavaScript异常，无文档横向溢出。
- 响应式补测：1440、1280、1152、1151、1024、768、767、480、320px。等待布局稳定后无Header交叠。
- 桌面路由：home、home/work、platform-check、chat、business、management、operations、canvas、agent/workspace；窄屏为home、platform-check、chat、operations、canvas。
- 机器结果与截图：output/design-audit/findings.json、audit.json、extended.json、breakpoints.json及同目录截图。基线源码摘要记录于findings.json，与output/design/report.json对应。

## 确认问题

| 编号 | 问题 | 实测与范围 | 现有检查为何漏掉 |
| --- | --- | --- | --- |
| DA-01 | 22个字体变量在当前DS运行环境未定义 | 7份CSS继续引用body/title/label旧变量；运营端H1/H2/H3均为16px，标题层级失效 | 原检查检查自建token定义与命名，没有检查引用是否能解析；body守卫甚至只匹配旧变量字符串 |
| DA-02 | 全局标题字体覆盖DS | globals.css的未分层h1-h4规则指定自建系统字体栈和700字重；运营标题实际不使用DS Inter/Noto Sans栈 | 只阻止了原生button/input/select覆盖，没有检查标题选择器 |
| DA-03 | 画布弹层丢失深色上下文 | canvas外壳有局部.dark，根html仍浅色；组织面板portal到body后为白色背景 | 浏览器机制未访问画布，也未核对portal主题上下文 |
| DA-04 | 恢复门禁写死英文 | RecoveryDialog给EntryCard传en-US；ChatWorkspaceAccess的双语动作数组两项均英文；中文偏好下仍显示Subscription required等 | 门禁测试覆盖复用和员工状态，未覆盖恢复弹层的语言 |
| DA-05 | 组织fallback规范冲突 | 48号JSON仍写verified-active_org_name；47号最新修订和实际代码使用组织简称缺失时的中性“组织” | 机器检查只与48号契约交叉验证Launcher，未验证tenant规则 |

这些问题保持open，不因旧门槛仍为绿色而关闭。后续修复时应先让对应回归断言失败，再修实现；不得改写标准使现状通过。

## 待核验与排除项

- Chat正文padding-bottom为0，而通用正文为80px；本次实际对话被订阅门禁阻挡，不能据此宣称已完成真实输入区的安全留白验收。此项保留待核验，不计入5项确认问题。
- 画布采用全视口舞台，不能直接套用普通正文80px padding；其0px不自动判为错误。
- 1152px下最初测到的Header交叠来自缩放过渡过程，350ms后布局正常，已排除“稳定布局重叠”结论。
- --overlay-backdrop虽未定义，但声明有明确rgba fallback，不算失效变量。
- 窄屏运营导航内层滚动有效，审计记录等末尾入口可以滚动到，不算被永久裁切。

## 检查机制结论

当前门槛能够阻断已有条目/组合事故和Launcher尺寸回归，但覆盖面仍不足。尚需补齐字体变量解析、全局标题覆盖、画布portal主题、恢复门禁locale及完整机器契约一致性。Figma/离线HTML、真实SSO/配额/跨账号调用仍不在本次通过范围内。

## 修复与复验记录

后续修复已完成DA-01至DA-05，本记录覆盖初次审计的open状态，初次发现作为历史保留。

| 项目 | 修复与实测 |
| --- | --- |
| DA-01 | 22个失效字体变量迁至当前DS角色；变量图检查通过。运营H1/H2/H3实测18/16/14px |
| DA-02 | 移除未分层全局标题排版，base层仅保留margin兜底；实测字体匹配DS角色 |
| DA-03 | 画布临时根级深色渲染上下文覆盖body门户，处理初始化时序，不写偏好存储；离开恢复用户主题。桌面/窄屏均通过 |
| DA-04 | 恢复弹层读取产品locale，补齐中文动作。桌面/窄屏的中英文门禁均通过 |
| DA-05 | 平台060标准先澄清，48号JSON同步neutral-organization-label；检查阻断旧fallback |
| Chat待核验 | 清除padding=0对安全区的覆盖。API拦截提供已准入展示context，桌面/窄屏实测80px，无真实模型调用 |

结果：31项结构检查与检查器自检、10项既有DS回归、11组浏览器场景通过；应用288项测试、TypeScript、文档编号和diff检查通过。证据命令核对源码/锁文件和12张截图哈希一致。变量复扫只剩带明确fallback的可选遮罩变量。

报告：output/design/report.json，契约2026-11-29.3。此结论覆盖本地实现与上述展示场景，不代表真实SSO/跨账号/配额/模型调用或Figma、HTML离线稿已验收。
