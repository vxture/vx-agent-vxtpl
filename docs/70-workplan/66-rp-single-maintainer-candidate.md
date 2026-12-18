# RP02–RP04续批 · RC版本与单人维护

2026-12-16。owner要求持续推进并按阶段汇报，随后明确唯一维护者stonesmoker，批准单人维护：PR保留强制CI、禁止直接推main、必需人工代码review人数0；发布Environment仍要求本人手动审批，允许审批自己发起的发布，Agent不审批。平台权威先补product_260 §12.1，DS/FW再同步。

## 阶段进展

| 阶段 | 实施 | 验证与状态 |
| --- | --- | --- |
| RP02版本登记 | DS三包manifest/CHANGELOG、41份版本声明和安装说明使用6.1.0-rc.0/15.0.0-rc.0/18.0.0-rc.0 | 三包registry元数据查询未列出目标版本；冻结安装、构建、完整守卫、严格exports通过；未上传包 |
| RP02保护配置 | main要求PR、quality-gate/preview-build且strict、review人数0、管理员不可绕过、禁force/delete；package-release指定stonesmoker | 已实际写入并重新读取，由DS发布检查器核验；prevent_self_review=false，can_admins_bypass=false；未审批具体发布 |
| RP03规则适配 | FW单人维护策略、来源/合并者/当前提交CI核验、保留多人独立模式负例；App1.0.0-rc.0及DS18.0.0-rc.0源manifest调整提案 | 发布专项71项通过；真实App源码仍private/0.0.0，候选转换只在隔离演练目录 |
| RP03远端保护 | 按批准模式实际尝试main保护和发布Environment | main写入HTTP403、Environment写入HTTP422；重新读取仍无审批规则，未改变可见性或绕过 |
| RP04组合核验 | 核对产品importer、重复包记录、SHA512长度及Windows行尾 | 运行/组合18项测试通过，现役产品严格审计仍拒绝；无正式依赖升级 |
| RP03/04安装演练 | 真实DS RC tarball＋显式提案App tarball，pnpm安装在D盘隔离目录，执行实际vxtpl适配器 | 结果以[机器证据](66-rp-single-maintainer-evidence.json)为准；不等同registry安装或生产采用 |

## 单人维护不是取消审批

两仓发布检查器区分明确配置的single-maintainer和independent模式。single模式必须且只能配置一名人类维护者，PR来源和合并者均为该账号，源码来自唯一main PR并绑定精确提交，CI必须为同提交最新success，未解决changes-requested继续阻断。Environment仍有required_reviewers，不能把规则列表为空当作无需审批。

Agent没有点击Approve，没有借GitHub凭证代替用户审批，没有改变FW可见性或套餐。DS远端保护已经实际生效，FW套餐阻断仍是实际前提，不能用本地策略或用户同意代替GitHub支持。

## RC候选准备与正式采用

DS当前源码是未发布RC候选，registry latest仍17.1.0。版本改动不构成发布；需要合入当前源码、同SHA CI与dry-run，再由owner批准具体产物。

FW的release-candidate.json记录App1.0.0-rc.0与DS18.0.0-rc.0的精确提案。candidateEdits检查包对完整、合法RC、DS peer及server core关系，不修改正式源码。rehearse-app在隔离目录复制已构建库、应用列明的manifest转换、打包后实际安装五包，再执行产品既有12组认证/撤权/启动候选检查。file解析仅存在于output演练，vxtpl主manifest与lockfile保持原依赖。该演练不能生成正式release acceptance、不能关闭真实平台验收。

产品组合审计补齐此前遗漏的pnpm portals/app importer校验：包表有某版本但产品实际specifier/解析版本不同，必须拒绝。重复包记录、错误SHA512长度、另一个产品的锁段和跨目录安装均拒绝；有效CRLF锁文件可识别。首版新增解析测试失败，修正首行边界后18项全部通过，保留失败日志。

本地安装首轮发现server精确core依赖仍走registry，修正为整个候选集合显式file映射后重跑。重跑期间因本轮新增单人维护源码触发输入摘要变化，最终检查正确拒绝该旧输入结果；停止修改被摘要覆盖的源码后重新执行，不把仅中间12项通过当最终演练通过。

最终演练已通过：五包真实打包、pnpm隔离安装、实际vxtpl12组检查和源码摘要一致性全部成功。FW全量407项源码测试、71项发布专项、DS12项发布策略测试、产品18项运行/组合测试通过；DS RC构建、冻结安装、完整守卫和严格exports通过。上阶段DS UI745/system358组件测试作为历史基线保留，本轮未因纯版本/发布策略变化重复执行组件全量测试；不把旧结果称为当前完整源码的新增全量证据。产品业务260项与Docker也未重跑，本轮未修改产品业务运行时。

## 全部批次与剩余

| 发布批次 | 状态 |
| --- | --- |
| RP01 规则与验收分层 | 本地完成，单人维护补充已同步 |
| RP02 DS发布 | RC源码版本、工程验证和远端保护完成；PR/CI/dry-run/具体发包仍开放 |
| RP03 FW App发布 | 发布规则与候选组合继续验证；套餐保护403/422、精确源码采用/发布开放 |
| RP04 vxtpl采用 | 组合防误用及本地安装演练推进；真实registry依赖/启动与平台验收开放 |

RP实际发包/采用剩3批，不能用准备子任务减少此计数。

| 产品批次 | 状态 |
| --- | --- |
| VT01 基线与工具链 | 本地完成 |
| VT02 注册、身份与权限 | 3/5，正式采用和真实平台2项开放 |
| VT03 门禁、外壳、首页、偏好 | 待实施 |
| VT04 运营、平台接入、验证 | 待实施 |
| VT05 AI、画布、任务、存储 | 待实施 |
| VT06 清理、模板、完整验收 | 待实施 |

产品剩5批未关闭，其中后续4批待实施。

| 体系批次 | 状态 | 剩余 |
| --- | --- | --- |
| S0 体系架构 | 提案交付 | 0 |
| S1 端身份与目录 | 本地完成 | 0 |
| S2 外壳与面板 | 本地完成 | 0 |
| S3 页面工作闭环 | 本地完成 | 0 |
| S4 配置与权限 | 本地完成 | 0 |
| S5 AI组合与连续性 | 本地完成 | 0 |
| S6 整体验收 | 平台/正式采用/视觉/CI人审发布开放 | 4 |
| EG01 双面门禁 | 本地完成 | 0 |
| AF03 | 开放 | 与S6重叠 |
| AF06 | RP02–RP04推进 | 与S6重叠 |
| PF08 | 开放 | 与S6重叠 |
| PF09 | 开放 | 与S6重叠 |

体系剩1阶段4项，与RP/VT和原AF/PF交叉不相加。下一步是DS候选源码PR/CI/dry-run、具体版本审批，FW组织支持私有保护后再配置并发布App；接着vxtpl精确registry安装与真实注册验收。本轮未提交、未发包、未部署、无生产DDL和真实平台请求。
