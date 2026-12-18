# RP01–RP04 · DS/FW发布与vxtpl精确采用

最新续批见[RC版本与单人维护](66-rp-single-maintainer-candidate.md)：owner已明确批准单人维护；DS main/发布审批保护实际配置并验证，RC源码版本已登记；FW写入保护仍403/422。以下独立审查及“未写远端”的记录保留为首批历史，不代表当前状态。

2026-12-16，owner批准四批连续推进。目标是让vxtpl成为真实registry包消费者，DS/FW按职责持续修正，不再等待完整稳定模板才首次接入；预发布与稳定版分开验收，审查/保护和实际授权要求保留。

## 全部发布批次

| 批次 | 已实施 | 当前状态与未完成 |
| --- | --- | --- |
| RP01 规则和验收分层 | 平台product_260 §12、DS发布标准、FW镜像；RC/stable版本、验收类别/延期清单、通道/包组/SHA/摘要核验、负例测试 | 仓内实现验证完成；标准和代码尚未PR合入 |
| RP02 DS发布 | 显式通道/选择集、独立审查/CI/保护检查；同SHA dry-run不可变tarball、整组核验后发布、既有版本/鉴权错误拒绝；实际三包打包和组件/守卫检查 | 实际发包未完成；需版本PR、main保护/审批环境与同SHA CI/dry-run |
| RP03 FW App两包 | rc/app优先；五类RC与八类稳定材料分开；固定产品提交的RC验收工作流；prepare/publish两侧保护、包组/通道/完整性及registry预检 | 实际发包未完成；私有main保护仍403，审批环境为空，未审源码/readiness/版本仍阻断 |
| RP04 vxtpl采用 | 精确DS+App组合/registry lock integrity/安装位置/DS peer/server core/AI完整对检查，RC不能进入稳定模板；CI纳入负例测试，保留现役客户模式 | 实际安装和平台验收未完成；不能填不存在的FW版本或file依赖；当前audit:cohort严格拒绝 |

发布四批中，RP01仓内规则完成，RP02–RP04三个实际发布/采用批次仍开放；不将准备脚本或本地tarball计为已发布。RP计划是AF06/S6-04的推进路径，与VT及S6交叉，不新增相加。

## 实现和当前事实

- 平台权威先修订在 `D:/MyWebSite/vxture/framework-app-ai-authority/docs/30-design/product_260_product-framework.md` §12及平台DS发布标准；然后同步到DS、FW、产品。没有另造平台认证/计费接口，未修改飞书通则正文。
- DS registry实际latest为17.1.0；本工作树仍是未发布Base UI major候选，不能覆盖17.1.0。下一受审版本组合为tokens6.1.0-rc.0/ui15.0.0-rc.0/system18.0.0-rc.0，当前manifest未自行改成已批准版本。新增API快照和10份缺失的文档版本基线已经登记；候选版本最终通过干净版本PR分配。
- DS发布不再推tag自动执行；dry-run先生成manifest和tarball，再由独立受保护的publish运行下载同提交/同通道/同选择产物，不重新构建。首个外部写入前核验全组文件、版本、导出和依赖、所有目标版本不存在；E401/E403/网络失败不能视作E404。prepare无packages:write。
- FW RC要求实现、packed消费者、隔离、浏览器/服务端边界、产品候选宿主五类材料；Figma/真实vxtpl/真实平台/用户视觉明确延期。stable继续原八类。两通道都保留独立PR人审、当前main CI、Environment审批及审批前后复核。没有把policy.ready或false验收项直接改为true，四包仍private/0.0.0。
- vxtpl新增 `pnpm audit:cohort --strict`，检查直接DS/FW精确版本、pnpm v9锁定integrity、安装manifest及产品内解析位置、严格DS peer和server→core版本；AI要么不装，要么成对。`pnpm test:migration`与既有CI测试入口覆盖运行契约和组合反例；五个required checks名称未改。

## 验证与失败记录

本轮全部机器结果、源码hash、原始日志及远端只读状态见[证据](65-rp-package-release-evidence.json)。

- FW发布专项57项通过，四个真实隔离tarball及app/ai/all三个选择演练通过；这些包使用明确的假设版本，只验证打包，不是release artifact。RC审计、prepare和本地publish拒绝路径有效，未调用真实publish。
- DS构建、UI745/system358全量组件测试、4项发布负例、完整guardrails及严格export检查通过；三份真实当前源码tarball的包名/版本/exports/依赖及完整性核对通过。它们沿用已发布manifest基线且来自脏源码，仅为pack probe，明确releaseReady=false，不能拿去发包。
- vxtpl运行/组合13项测试、runtime与ruleset/SCA配置守卫通过；当前严格组合审计失败为预期，原因是仍DS^5、缺FW正式依赖。没有重新执行产品业务260项或Docker构建；本轮无业务运行时代码改动，VT02既有证据单独保留。
- 初次FW全量测试因系统C盘空间为0，6项SQLite写入返回SQLITE_FULL。保留原日志；将测试TMP/TEMP移到D盘后全量392项通过，新增工作流断言后的最终全量复验另记机器证据，不把磁盘故障计为通过。没有删除用户文件或修改系统临时目录，只改本命令环境。
- DS第一次guardrails发现新增公开API尚未入快照；显式登记major候选后严格检查通过。后续发现10份缺版本声明并补齐当前manifest基线，完整链复验通过。保留首次失败；没有放宽检查。
- registry初次查询未带读取配置返回401，使用现有环境token的临时npm配置后成功读到latest17.1.0。该配置仅包含环境变量引用，不记录或打印token，没有申请替代凭证。

## 真实阻断与下一步

本轮只读复核：FW私有仓main保护HTTP403（接口要求升级套餐），package-release无规则/can_admins_bypass=true；DS公开仓main protected=false、规则集为空、无发布Environment。未改可见性、套餐、远端保护或审查记录。以上条件无法靠本地测试或“批准实施”替代。

下一步需要补齐保护及独立人类reviewer，合入当前实现和干净版本PR，取得同SHA CI与RC验收/dry-run，然后按DS→FW App→vxtpl顺序发布/精确安装。发布Environment审批只能由人类执行，agent不自审。真实注册和平台回执继续验收，发布包本身不授予运营或客户权限。

## 产品与体系全部批次

| 产品批次 | 状态 |
| --- | --- |
| VT01 基线与工具链 | 本地完成 |
| VT02 注册、身份与权限 | 3/5；正式依赖/启动采用和真实平台2项开放 |
| VT03 门禁、外壳、首页、偏好 | 待实施 |
| VT04 运营、平台接入、验证 | 待实施 |
| VT05 AI、画布、任务、存储 | 待实施 |
| VT06 清理、复制模板、完整验收 | 待实施 |

仍5个产品批次未关闭，其中后续4批待实施。

| 体系批次 | 状态 | 剩余 |
| --- | --- | --- |
| S0 体系架构 | 提案交付 | 0 |
| S1 端身份与目录 | 本地完成 | 0 |
| S2 外壳与面板 | 本地完成 | 0 |
| S3 页面工作闭环 | 本地完成 | 0 |
| S4 配置与权限 | 本地完成 | 0 |
| S5 AI组合与连续性 | 本地完成 | 0 |
| S6 整体验收 | 真实平台/正式采用/视觉/CI人审发布开放 | 4 |
| EG01 双面门禁 | 本地完成 | 0 |
| AF03 | 开放 | 与S6重叠 |
| AF06 | RP发布接入准备推进，未正式采用 | 与S6重叠 |
| PF08 | 开放 | 与S6重叠 |
| PF09 | 开放 | 与S6重叠 |

体系剩1阶段4项，原AF/PF与S6交叉不相加。没有提交、合并、远端CI触发、发包、部署、生产DDL或真实平台登录。
