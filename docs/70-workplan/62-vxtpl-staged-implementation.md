# vxtpl 分步实施

2026-12-16，用户批准开始实际产品分步实施。历史 Framework 候选不等于产品已经迁移，本计划单独记录产品改动、真实运行路由与验收。

## 批次与顺序

| 批次 | 范围 | 当前状态 | 退出条件 |
| --- | --- | --- | --- |
| VT01 | 现役基线、Node24、本地/CI/容器一致、源码和包依赖盘点 | 本地完成 3/3 | frozen安装、产品类型/测试/Linux镜像构建及启动、运行契约和清单通过 |
| VT02 | 产品配置、客户/运营双身份、服务端准入与权限绑定 | 3/5 已完成，第 4 项通过开发接线验收 | 已发布 RC 安装与启动挂载通过，完整收口还需稳定版进主干与真实平台验收 |
| VT03 | 门禁、公共入口、应用外壳、首页、导航与个人偏好 | 开发分支通过 | 已验证三档宽度、四项偏好、双端入口与共享用户面板，真实平台与稳定版纳入 VT02／VT06 验收 |
| VT04 | 运营、平台接入与验证接口 | 正式预检 10/10，已核对 C3 计量回放、Atlas 路由及 Runos 回报 | 核对同一正式工作区的开通、回调与权益，补齐额度与其余调用验证。缺少执行器的项目保留规划中 |
| VT05 | AI会话、画布、任务、附件、调度与存储 | 正式 AI RC、响应后执行、原任务号、失败回执和 PostgreSQL 重启恢复通过开发验收 | 稳定版采用、独立调度授权、上游客户态回执查询、附件拓展与真实平台复验 |
| VT06 | 旧实现清理、复制模板契约、产品全链路及交付验收 | 独立副本通过基础路由与 PostgreSQL 助手宿主验收，正式生成器覆盖默认版和示例版 | 按路由核对旧机制，完成副本数据库 HTTP／浏览器及实际产品接线验收 |

VT02–VT05 使用经过审查并发布的精确版本。已发布的 RC 用于开发分支接线，生产主干采用稳定版本。依赖发布和真实平台验收按批记录。

## 连续交付的阶段目标

最终交付为可从正式包安装、持续运行且能复制到新产品的 vxtpl。每段以
下面的可复验结果收口，单次测试、PR 或预演成功作为阶段内的进展记录。

| 阶段 | 交付条件 | 当前工作 |
| --- | --- | --- |
| 1. 生产基线与接线准备 | 核对生产域名、现役提交、客户注册和数据库账本。准备独立运营注册与最小授权。为 DS／FW 固定正式版本、主干、验收证据和审批路径 | 现役 `v0.4.12`。生产库只读核验已完成，数据库迁移候选见 PR #127。DS 稳定三包已发布并读回，FW 稳定证据及发布路径仍开放 |
| 2. 稳定包采用与生产产品验收 | 使用正式 registry 的七个稳定包，校验锁文件和完整性。通过主干检查后部署精确候选，验证双端登录、准入、撤权、跨端拒绝、平台回执与实际界面 | 草稿 PR #123 继续接入开发验证。客户现役会话保持，独立运营注册、数据迁移和生产采用仍开放 |
| 3. 模板交付 | 以最终提交生成独立副本，验证冻结安装、真实数据库启动、浏览器及双端主链路。逐条核对旧实现和保留的规划能力，完成交付 | 生成器、二次生成、离线 HTTP、助手宿主 PostgreSQL 重启已验收。完整副本数据库 HTTP 与浏览器仍开放 |

同时推进能独立验收的工作。平台配置、生产变更和原生环境审批按各自
的授权执行。报告列出已验、待验及具体外部依赖，保留 VT01–VT06 总表。

### 生产优先交付

维护者确认首个可用版本直接使用现有正式域名 `https://vxtpl.ruyin.work`。暂停临时入口、
预发布双端登记和 Beta 部署。首轮正式验收聚焦客户登录、工作台、一次挑战执行及同一记录
的回显，并在实际工作区核对 C3 当前序号。Framework 稳定采用及其余完整交付能力仍在后续批次。

`v0.4.13` 的镜像构建和生产审批通过。部署主机从 GHCR 拉取最后一个镜像层时耗尽
45 分钟作业时限，GitHub 结束本次运行。两次健康回读确认线上仍为 `v0.4.12`。
正式站通过已有 Accounts 会话完成登录回跳，工作台可打开既有挑战记录详情。
新挑战及结果回显留在切换后验收。PR #129 在现有 GHCR 拉取达到 15 分钟时切换到同标签的
ACR 镜像，经脚本复演和主干检查通过，合入 `d77f0ce`。已提交 `v0.4.14` 继续生产发布。
[v0.4.13 部署](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50339682869)
· [修复 PR #129](https://github.com/vxture/vx-agent-vxtpl/pull/129)
· [v0.4.14 部署](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50350298472)

`v0.4.14` 经生产审批部署成功。部署日志显示本次 GHCR 正常拉取，容器两次健康验证通过。
正式域名回读 `production`、`v0.4.14`、`d77f0cea`，PostgreSQL 和 Redis 探测均有响应。
用已有正式客户会话进入工作台，执行一局 Emberstorm。实际成绩 `7.39s`，工作台生成新记录，
通过「查看上次记录」打开同一详情，刷新后成绩仍一致。正式接入演示预检为 `10/10`。
Opera 显示开通回执「空间已就绪」。该条回执显示的时间早于本次部署，且平台汇总仍提示开通、
投递和权益分布在不同工作区。同一工作区的 C3 全链路及发布后新回执仍待验证。

同一正式验收工作区再次预检 `10/10`，平台实时准入通过，权益读取和本地开通记录可见。C3 一次
计量及回放返回原平台事件 `9f413049-4d51-4bcd-ae3f-84a5de36841c`。首次应答明确「额度未覆盖」，
这里只确认事件入账和幂等，额度扣减待实际额度池验证。Atlas 路由 `chat/default` 实际返回
`deepseek-v4-flash`，请求 `1d3e1ba6-f46d-4e76-84c6-d33d64930759`。Atlas 指定模型请求
`8a70dbc6-9adc-4ebb-a053-f8f822b8c211` 的请求和实际模型同为 `deepseek-v4-flash`。Runos 的
固定样本文档转换成功且结果回报获确认，回执 `01a28a75-cec7-72d6-9a79-ca95fc59ca4d`。
刷新后这三条提供方回执可由预检直接恢复。C3 的回执在 `v0.4.14` 需要再次显式回放才能看到。PR #130
复用已有当日会话范围缓存恢复 C3 回执，保留首次覆盖状态，预检不发起计量写入。249 项应用测试
通过，修复已合入 `e866db0`。正式站待 `v0.4.15` 发布复验。Opera 汇总独立取产品最新开通及
投递记录，各自只取一条。现有汇总仍不能复核指定工作区的同一代投递、开通回执和权益。
[PR #130](https://github.com/vxture/vx-agent-vxtpl/pull/130)
· [v0.4.15 部署](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50363770476)

2026-12-18 确认先完成 production 的功能和使用效果。现役 `https://vxtpl.ruyin.work`
报告 `production`、`v0.4.12`、`206f088b`，PostgreSQL／Redis 探测均有响应。
匿名客户业务页跳转门禁，独立运营准入 API 返回 404。平台登记的
`vxtpl.vxture.com` 本次请求返回 404。已回读正式客户的登录回调和登出回跳，
正式运营客户端在 Opera 未接入。客户真实退出、双端授权和真实平台回执仍待复验。

生产库账本核验修复由 PR #125 合入 `a575e0d`。PR #126 去除 PostgreSQL 掩码密码字段
导致的误报，合入 `e6bcb6e`。固定最新提交的 `action=verify` 检查产品与助手表、服务角色
登录状态和待应用迁移。维护者批准后运行成功。实际生产库有 11 张既有表，账本不存在，
运营授权、审计、助手状态和附件表均不在清单。本次未执行 DDL。
[PR #125](https://github.com/vxture/vx-agent-vxtpl/pull/125)
· [PR #126](https://github.com/vxture/vx-agent-vxtpl/pull/126)
· [生产只读核验](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50257086923)

历史生产运行记录和 ADR-008 指向 `bootstrap_through=0003`。PR #127 在创建账本前检查
用量归因字段和挑战分数约束。账本登记与新 DDL 使用事务，缺少已审核 DDL 文件或旧库
指纹不符会终止。该 PR 补入附件表迁移和 Prisma 模型，使 `0004` 至 `0006` 可独立于
应用候选安排生产迁移。PR 已合入 `fedd747`。PostgreSQL 16 CI 复现旧库无账本，执行
3 条新迁移，重复运行应用 0 条并回读 7 条账本记录。生产 `apply` 锁定 `fedd747`，
经维护者审批执行成功。日志确认旧结构指纹、账本补登和 `0004–0006` 应用成功，
回读到运营授权、运营审计、助手状态、附件四张表。线上仍为健康的 `v0.4.12`。
[迁移 PR #127](https://github.com/vxture/vx-agent-vxtpl/pull/127)
· [PostgreSQL 16 复演](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50259520595)
· [生产迁移](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50259988405)

候选 `d35c7ff` 补齐身份启动恢复、运营概览和平台预检失败返回入口，更新生产域名示例。
配置与审计标记规划中。应用 255 项及脚本 28 项测试、类型检查、Linux 开发 CI 和 CodeQL 通过。
独立副本保留各自的域名生成规则。Playwright 核对首页默认外框 1536px、1440px 内容加左右
48px，390px 视口无横向溢出。运营门禁区分 ADMIN。助手权限提示按入口语言显示，允许收起
首页助手，协作空间的权限链接保留回到协作空间的目标。浏览器证据来自本地开发环境。
DS 稳定发布使用已审查预演 `50245621583`。维护者批准后，tokens `6.1.0`、UI `15.0.0`
和 System `18.0.0` 发布成功。重新下载三包，SHA-256 逐件与预演一致。
vxtpl `d35c7ff` 的独立副本由 Registry 安装上述 DS，使用 FW 主干 `de633bb` 的四份工程
tarball。冻结锁文件、严格 peer、核心唯一实例、类型及 255 项应用测试通过。FW 工程包以
本地覆盖解析依赖，正式 registry RC 的 DS peer 仍锁定 `18.0.0-rc.0`，不能直接混装。
[产品 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123)
· [开发 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50256453946)
· [DS 稳定发布](https://github.com/vxture/vxture-design/actions/runs/50253705578)

### FW 稳定发布控制接线

维护者确认继续使用私有 FW 源码仓与公开控制仓。已将规则补入平台 `product_260` §12.4。
控制仓 PR #10 合入受保护主干 `8d36c69`，`publish-stable` 已登记。流程校验维护者原生
审批、同提交来源、八类验收、四份 tarball 及现有私有 RC 标签。默认只核验，正式写入另用
审批后的包凭证。Registry 实测四个包各有 `1.0.0-rc.0` 的 `rc` 标签。

FW PR #30 固定四包 `1.0.0` 和 DS `18.0.0`，新增私有验收入口与只读准备任务，
当前 PR 检查通过并合入 `aa9f5c5`。合入树和受查 PR head 一致。
同提交主干 CI 与隔离工程验收均通过。下载私有产物并核对 FW／DS SHA，源码 419 项和
React 62 项通过。此次运行的正式 `stable-acceptance` 因尚未提交真实验收包而跳过。
正式 readiness 保留 planned。通过仓库检查、构建、81 项发布测试和四包打包。用
FW PR 的四份本地 `1.0.0` tarball 与 Registry DS `18.0.0` 组装 vxtpl `b955091`，
严格 peer、冻结安装、类型和 255 项测试通过。控制仓 19 项测试通过。
独立本地预览恢复，`/home`、`/assistant`、`/operations` 返回 200。Playwright
记录 1868px 首页和 390px 运营门禁，保留浏览器截图。该预览未接真实 OIDC，覆盖
范围为公共与开发状态。
完整正式验收仍需候选在真实平台上的产品签入、平台回执与视觉记录。现役生产仍运行
旧提交，产品候选的生产切换受稳定包校验约束。需落实独立授权的候选验收地址和绑定
账号，才能取得该提交的真实回执。
[控制仓 PR #10](https://github.com/vxture/framework-release-control/pull/10)
· [FW PR #30](https://github.com/VXTURESTUDIO/vxture-framework/pull/30)
· [FW 主干 CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50268500160)
· [FW 主干工程复验](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50268794686)

### 受限候选入口准备（暂停）

维护者确认建立临时入口，供 production 切换前取得该候选的真实平台回执。候选用产品
`b955091`、FW `aa9f5c5` 私有工程运行的四份原始 tarball 和 Registry DS `18.0.0`。
逐份重算 SHA-256，隔离锁文件摘要为 `d4b5e86f2a00532f3f7bc9e7e39482e7f300f2a30ea21b4a13f76175ce8b6fe5`。
冻结安装、Prisma 生成及 Linux Next standalone 构建通过，镜像摘要为
`sha256:7b7a547ccb44ee2166311873c93c986d9cb78d625ed42257e86d562fa3781a2d`。
独立容器以空库应用 baseline 和六条增量，账本七条、产品表十五张，Redis 返回 PONG。
候选应用以非 root 用户运行，只监听本地回环地址。`/`、`/gate`、`/operations`、`/home`、
`/assistant` 和 `/api/health` 返回 200，健康响应中回读到完整提交 `b95509163a125ebe6bd995a06af9cc349e9f184f`。
OIDC 尚未装配，受保护 API 返回 503。生产 `/api/health` 同次复核仍为 `v0.4.12`、`206f088b`。
PR #123 的开发运行通过，目标主干的 `test-coverage` 中稳定版组合检查仍拦截 RC 依赖。

平台源码存在 stable／beta／canary 登记。当前 FW 注册和运营授权合同只接受 stable／beta，
现役客户占用 stable。暂用已支持的 beta 运行语义准备隔离候选，保留单独部署编号、数据库、
Redis、OIDC 客户端和数据范围。长期 Beta 的部署与验收规划按原顺序处理。

受管入口核查发现 `beta-vxtpl.vxture.com` 仍无 A 记录。Tailscale Serve 未在现有 tailnet 启用，
试跑已退出，Serve 和 Funnel 均无配置。现有 worker-01 SSH 别名缺少可用的登录密钥，
worker-03 别名因主机键变化被严格校验拒绝。平台 `sync-product-edge` 面向经审核的共享边缘
配置同步，要求生产环境审批。现阶段候选仍在本地，临时 HTTPS 入口及平台回程尚未证实。
Opera 已可读取。正式客户已启用并有登录观测，正式运营和预发布双端尚未登记。
运行健康显示当前版本缺绑定的产品 ready 回执。平台 `/provisioning/ack` 的当前合同仅接受
stable channel 的绑定回执。临时入口可验证双端登录和其他适用能力，正式 C3 开通回执需随
正式发布在指定工作区验收。落实临时域名、授权主体及身份平台回程后，再登记两端的精确
登录回调、登出回跳和后台登出地址。

完整产品验收按使用顺序执行。客户侧覆盖入口、门禁、首页、三档内容宽度、四项偏好、
业务历史和结果。运营侧覆盖识别、独立登录与撤权、自动预检及客户验收跳转。助手侧覆盖
开关、确认模式、技能、附件和画布，任务执行后的原请求与回执可重查。保留真实接口结果，
核对桌面与移动布局。生产发布由受审提交、稳定锁文件、迁移记录与健康身份共同确认。

### VT04 续批 · C3 当前版本开通回执

恢复后再次读取生产 `v0.4.12` 和隔离候选 `b955091` 的健康身份。继续调查 Opera 未绑定的
开通回执，发现产品将序号只放在 `detail.seq`，平台按缺少顶层 `seq` 处理为历史回执。
[PR #128](https://github.com/vxture/vx-agent-vxtpl/pull/128) 基于 vxtpl 主干修正请求和应答：
使用绑定正式客户端的工作区票据，将当前序号放在顶层。回读当前序号、范围、通道和 `bound`
后才记录成功。新标记与旧回执记录使用不同键，同一版本可由自动对账补发。覆盖原票据范围、
错版本及重放，以及预发布诊断和拒绝正式 Webhook。本地 249 项应用测试和类型检查通过。

修正经 PR #128 合入 `695b74d`。当前本地候选 `b955091` 继续作为开发记录。真实 C3 回执按
正式渠道在授权工作区复验。临时 HTTPS 主机名与预发布回调退回后续计划。

### Beta 环境规划参考

ADR-002 和 ADR-007 记录 vxtpl 自身仅运行正式栈。模板已带 `beta-*`
路由。2026-12-18 只读回查，GitHub 只有受审的 `production` 环境，
`beta-vxtpl.vxture.com` 无 A 记录。平台基础设施登记已预留该域名，
端口须按组织登记表核对。正式端继续由现有发布流程管理。

Beta 的环境、部署与验收设计留待生产交付结束后单独评审。
候选结构使用 `/srv/md1/vxtpl`、`vxtpl-beta` Compose 项目、独立
PostgreSQL 和 Redis。目标的 ingress、部署编号、Cookie、OIDC 密钥
及商业状态按 beta 配置。用现有部署与 db-init 流程，先确定受审候选提交、
环境变量和端口，再部署，最后按相同 SHA 初始化和回读数据库。

| 验收项 | 目标与应留证据 |
| --- | --- |
| 域名与运行 | 核对组织端口登记，确认 beta DNS、证书及独立栈。健康接口应报告 beta 与候选提交对应的构建身份 |
| 租户登记 | `vxtpl-beta`。完成 `/auth/callback`、`/`、`/auth/backchannel-logout` 的同源登记 |
| 运营登记 | `vxtpl-operations-beta`。完成 `/operations/auth/callback`、`/operations`、`/operations/auth/backchannel-logout` 的同源登记 |
| 双端身份 | 从该环境用真实测试工作区与员工身份验证登录、跨端拒绝、准入、权限移除、中央退出及运营审计 |
| 平台接入 | 自动读取 C1/C2/C3、Atlas、Runos 可用状态。仅用专用测试工作区执行已接真实接口的计量与能力验证，保存回执 |
| 测试数据与助手 | 使用独立数据和测试额度运行任务、文本附件与重启恢复，复核原任务号与上游真实回执 |

部署回读使用 `pnpm run doctor --stage beta --url <beta-origin>
--expect-version <tag> --expect-sha <commit>`。候选验收命令同时
校验产品身份、目标环境、版本和健康接口报告的 SHA。现有构建发布八位
SHA 前缀，正式验收记录仍保留完整提交及构建运行。

## DS／FW 稳定版候选与产品组合验收

2026-12-18，DS 稳定版候选为 tokens 6.1.0、UI 15.0.0、System 18.0.0。
正式 registry 查得三个目标版本均未占用。版本、安装表和 42 份版本声明
由 DS #169 通过质量、浏览器预览和 Sonar 检查后合入 `a323343`。
本地构建、类型、13 项发布测试、React Server 入口和包消费检查通过。
PR 与合入提交的 Git 文件树完全一致。主干质量门禁和浏览器检查通过，
同一提交的 `stable/all` 正式预演成功。下载三份产物后复核了源码提交、
包清单、精确依赖、公开入口和 SHA-256。正式发布仍待完成。

从 FW 私有 main `474d56f` 以同一 DS 候选构建四包。在隔离打包目录中，
版本设为 1.0.0，App／AI 核心固定 DS 18.0.0，两个 server 固定依赖各自
的核心 1.0.0。vxtpl `1bf8c9d` 独立副本从实际七份 tarball 安装并开启
严格 peer 检查，逐包核对安装位置、摘要、lockfile 完整性以及 server
所用的核心实例。Prisma 生成、类型检查和 253 项应用测试通过。HTTP
检查 9 条入口返回 200，未配置数据库的助手 context 返回 503。
随后换装正式预演的三份 DS 产物，保留四份本地 FW 候选，逐包核对
lockfile SHA-512，严格 peer 安装、Prisma 生成、类型和 253 项应用测试
再次通过。证据保存在 FW 独立工作区 `output/stable-consumer`。
真实平台验收及 registry 正式采用仍开放。

正式 DS 预演包和四份 FW 候选的 App／AI 服务端入口通过 Node 解析、
浏览器条件拒绝和浏览器打包拒绝检查。产品浏览器 bundle 可构建，
模块清单未带入服务端包或 FW 工作区源码。
使用同批 DS 与 App 候选包另建独立消费者，产品双端适配器 14 项通过，
包括签名 OIDC 回调、会话投影、中央撤权、跨端拒绝和运营本地权限收回。
这 14 项使用隔离身份夹具，验收记录为 `identity-candidate/candidate.json`。

FW 私有 main 保护读取仍为 HTTP 403。公开控制仓现有审批验证覆盖 App／AI
RC。FW 稳定版发布流程仍缺同一主干提交的正式八类验收产物，目前的
`pl-final-validation` 输出为隔离工程证据。还需 Figma、用户视觉确认、
真实产品和平台验收，以及稳定版发布路径。FW 80 项发布测试通过。
产品 PR #123 仍依赖已发布 RC。
[DS PR #169](https://github.com/vxture/vxture-design/pull/169)
· [DS 主干 CI](https://github.com/vxture/vxture-design/actions/runs/50244952758)
· [DS 发布预演](https://github.com/vxture/vxture-design/actions/runs/50245621583)
· [FW 主干 CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50079084936)

### FW 工程复验与设计基线

当前 FW main 的隔离工程任务重新运行后，在旧 DS pin 编译失败。FW #29
将 DS pin 切为已合入并完成稳定预演的 `a323343`。验收写入实际 DS
checkout 和输入摘要，核验测试全量通过，同时允许基线以上的新增用例。
提交 `942900d` 的工程 CI 通过，418 项源码测试、62 项 React 测试、
隔离 PostgreSQL／Redis、七包安装和 8 个篡改控制均成功。
PR 合入为 `de633bb`，合入前后文件树一致。主干隔离验收重新通过，
产物记录已回读并匹配 FW／DS 两个完整 SHA。vxtpl `5662827` 将
环境与健康接口 SHA 核验加到 doctor，验收命令已写入平台接入清单。
[原始失败](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50248553116)
· [FW PR #29](https://github.com/VXTURESTUDIO/vxture-framework/pull/29)
· [合入后工程验收](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50250617291)
· [vxtpl PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123)

Figma 已回读 DS 面板资产和 Framework 的正式参考文件。DS 商用外壳旧稿
标为历史参考，现行 Header 以 Framework 文件的 G1–G9 契约为准。
Framework 文件存在首页、三区业务、全宽画布、门禁和管理列表。AI 文件页
仍标为 Draft，模板列有 420／560px 和移动、平板稿，后续按当前产品
448／672px 及协作空间实测对照。现有记录支持按资产逐项对照，完整视觉
验收与 DS 18 团队库发布状态仍待确认。
[Framework Header](https://www.figma.com/design/2dlR42seWXdkTOrbqOJqNj?node-id=100-2)
· [Framework 模板](https://www.figma.com/design/2dlR42seWXdkTOrbqOJqNj?node-id=1-3)
· [AI 设计草稿](https://www.figma.com/design/Fxrb8llzofI9MuNqQvTSEJ?node-id=3507-24)

## 产品交付范围

保留 Emberstorm 作为轻量业务模块，验证真实的列表、详情、执行、结果和历史记录。vxtpl 同时交付可复制的产品基础，验收以产品路由和可复验结果为准。

| 能力 | 产品验收 |
| --- | --- |
| 双端入口与身份 | 客户和运营各自登录、退出、撤权、门禁和权限回执。真实平台注册、运行环境及认领测试账号归 VT02。 |
| 外壳与首页 | 独立首页、带导航的三档内容区、无导航的三档内容区、无导航全宽画布。用户面板统一控制主题、密度、字号、宽度。VT03 验证移动端、跨页和刷新。 |
| 页面与业务动作 | 用挑战业务验证从列表进入详情、发起执行、查看结果和历史。配置修改由运营权限及审计覆盖。VT04 验证失败、重试与回执。 |
| 平台与运营 | C1、C2、C3、Atlas、Runos 与运营授权逐项关联真实接口。读操作尽量自动验证，写操作显示目标与回执。重要且仍无接口的能力标明规划中。 |
| AI 与协作 | 对话面板、独立协作画布、技能、确认模式、附件授权、任务进展和会话恢复。语音输入按已确认范围提供示意。VT05 用真实接口和可重查结果验收。 |
| 模板复制 | 产品品牌、路由目录、业务能力和部署参数可替换。安全边界、稳定依赖、数据库迁移和测试随模板复制。VT06 用独立复制品做安装、构建和启动复验。 |

### VT05 首批 · 小影侧栏与协作空间

`/home` 和 `/chat` 的 Header 可开关助手。独立 `/assistant` 左侧显示协作进展和成果，右侧复用同一对话组件。使用已发布 FW AuxiliaryHost 和 DS 的助手入口、工具栏、上下文及输入组。默认逐项确认，可切换普通对话直发，选定技能后始终显式确认。沿用现有 `/api/chat` 的客户准入、模型与技能授权、Atlas 和 Runos 执行及计量。

草稿、对话和已收到的回执按账号及工作区保存在当前标签页。刷新遇到未完成请求显示结果待确认，保留草稿。浏览器验证 448／672px、56px 头部、390px 双视图、确认前零调用及跨页／刷新恢复。对接隔离的 Atlas 和 Runos HTTP 服务验证文档转换、两端同一任务 ID、画布回执和刷新无重复派发。248 项应用测试和 Linux 开发 CI 通过。[草稿 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123) · [开发 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50055425706)

截至本次回读，GitHub Packages 仅有 FW App／App Server RC，AI Framework 和 AI Framework Server 没有可安装版本。附件上传、任务调度、带权威回执的查询／取消及跨设备存储仍开放。语音按用户要求为示意。现有模型与工具链仍需真实客户验收环境实测。主干采用仍需 DS／FW 稳定版。

### VT05 续批 · AI RC 候选与任务持久化

FW 从当前 main 准备同版 `1.0.0-rc.0` 的 AI 两包，DS peer 固定 `18.0.0-rc.0`，AI Server 的 tarball 锁定同版 AI Core。独立候选清单纳入源码摘要。修正 AF02 取证脚本固定读取 `0.0.0` 文件名的问题，改为按 manifest 核对。415 项源码测试与 79 项发布测试通过，Linux CI 整体通过，包含 AF02／AF04／AF05／AF06 专项。本机 AF04 重试确认离线缓存缺依赖，以 Linux 专项复验。FW 私有 main 保护仍返回 403，发布环境无审核规则，既有公开控制流程只覆盖 App RC。 [FW 草稿 PR #27](https://github.com/VXTURESTUDIO/vxture-framework/pull/27) · [FW CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50058921336)

vxtpl 提交 `ff11c69` 增加 PostgreSQL CAS 与 `0005_ai_scope_state.sql`。隔离安装真实 AI 候选 tarball，在 PostgreSQL 复验首写与更新并发、重复提交、单次执行、重连后回执、范围隔离、执行前撤权与未知结果禁止重派。服务角色的删表、删数据和范围键改写均被数据库拒绝。该验证使用测试执行器。248 项应用测试、类型与 14 表一致性、Linux 开发 CI 通过。现有产品路由尚未挂载 AI Server，生产 db-init 未执行。 [vxtpl 草稿 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123) · [开发 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50058511042)

### VT05 续批 · 可复跑 PostgreSQL 验收与 AI 发布控制

vxtpl #124 从当前产品 `main` 单独提交 DDL、Prisma CAS 适配器与验收入口，
避免依赖仍在开发的 #123。验收使用确切安装的 AI 1.0.0-rc.0 两包与隔离
PostgreSQL，记录 5 项结果、包 SHA-256、适配器和 DDL 摘要。严格类型检查及
14 表一致性通过。`f5d9811` 的 CI 及安全检查已通过。随后修正
复制模板时带连字符的产品代号转为 PostgreSQL schema 名，连续两代副本
的 DDL、Prisma、适配器和验收脚本名称一致。最新提交 `edb6c1a` 的 CI 和安全检查全绿。
[vxtpl PR #124](https://github.com/vxture/vx-agent-vxtpl/pull/124)
· [产品 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50069615577)

FW #27 增加独立 AI 验收与只读准备，按精确产品 main 提交验证实际适配器，
并封存当次通过的两份 tarball。App 与 AI 分别取证；两组合验要求两份产品
证据。80 项本地发布测试和仓库检查通过，提交 `ccd8714` 的全量 CI 通过。本机用两份
真实候选包另行核对验收交接，可拒绝改包和不同 FW 源提交。[FW PR #27](https://github.com/VXTURESTUDIO/vxture-framework/pull/27)
· [FW CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50067953625)

公开控制仓 #9 增加 AI 独立请求、原生审批复核、默认只读验证及专用写凭证
入口。17 项本地测试及 CI 通过，覆盖 App 向后兼容、错用准备产物、产品提交
漂移、候选包摘要变化和审批缺失。平台权威 §12.3 已记录该扩展提案。
[控制 PR #9](https://github.com/vxture/framework-release-control/pull/9)
· [控制 CI](https://github.com/vxture/framework-release-control/actions/runs/50067955356)

本地候选证据和三个草稿 PR 已就绪。正式步骤依序为合入 vxtpl #124 并取受审
main SHA、由维护者核对 FW #27 当前 CI 与合入，随后运行 AI 只读验收和
`prepare-ai-rc`。控制仓合入后用该私有产物与专用请求做原生审批下的只读演练。
正式写入使用单独的包凭证和一次具体审批。AI 包发布、任务/附件 BFF、跨设备
持久化、真实平台及 VT06 产品交付仍开放。

### VT05 · 主干合入与正式只读验收

vxtpl #124 已合入 `4e6d29b3219e2b01c0a24d5bef3613f8d53c5a1a`，
产品主干 CI、CodeQL 与 gitleaks 通过。FW #27 已合入
`a89e1c4fa6b6ad4a754248f20ef2b47318efa1dd`，使用该产品提交启动 AI
RC 主干只读验收。公开控制仓 #9 已合入
`8e9b01f5b27c0a6d1e66e3b45a6f86e87ea09555`。
[产品 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50070572534)
· [FW 主干 CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50070774507)
· [AI 主干验收](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50070843468)
· [控制仓主干检查](https://github.com/vxture/framework-release-control/actions/runs/50070917789)

AI 主干验收五类证据均通过。已下载并复核整个证据索引、5 项 PostgreSQL
检查、两个包的 manifest 与 SHA-256。验收归档 `17123174438`。FW 主干 CI
首次在 PF07 浏览器用例初始化中遭遇 Redis `PING` 连接拒绝，已在原提交上
启动失败作业重跑。第二次通过 PF07，随后在 PF04 暴露测试撤权范围竞态。
测试夹具修复已提交 FW #28，包含共享 Redis 启动就绪和仅撤销运营会话，
本地完成就绪等待的成功/超时验证。合入后重新在新 FW SHA 上生成验收材料。
控制仓主干质量门已通过。[FW 修复 PR #28](https://github.com/VXTURESTUDIO/vxture-framework/pull/28)
· [修复 CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50076467825)

#28 通过全量 CI（含 PF07 与 PF04 浏览器），已合入 FW `474d56f0ed836ad00f3bf4aa32e645069c0ddb9b`。
已保留同一 vxtpl 主干提交并重启 AI 验收。旧 FW `a89e1c4` 的验收证据留档，
发布准备绑定新主干与新验收产物。
[新 FW 主干 CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50079084936)
· [新 AI 主干验收](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50079107696)

新 FW 主干 CI 与 AI RC 验收均通过，归档 `17127988630`。已复核精确提交、
5 项 PostgreSQL 检查与两包 SHA-256。`prepare-ai-rc` 已封存同一对通过验收的包，
私有归档 `17130455817`。本地用控制仓验签脚本重读 GitHub 运行、提交、合入
来源与包内容，完整通过。专用请求已存入控制仓发布环境，并提交
`publish=false` 只读验证。`stonesmoker` 已在 GitHub 批准 `package-release`，
运行 `50082755486` 首次尝试通过，正式写入步骤跳过。复核 FW 与控制仓 main
均为请求对应提交，私有归档有效，组织可见包列表中两个 AI 包名尚未出现。
AI 专用 `FW_AI_RC_PACKAGES_TOKEN` 已保存到 `package-release`。正式写入以同一
请求摘要和归档发起，GitHub 正等待 `stonesmoker` 的环境审批。审批后作业将核查
目标包名和凭证权限，按核心包、服务端包的顺序发布并核对 registry 回执。
生产迁移仍待后续产品发布。
[只读打包](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/50081455973)
· [控制仓已审批只读验证](https://github.com/vxture/framework-release-control/actions/runs/50082755486)
· [正式写入审批](https://github.com/vxture/framework-release-control/actions/runs/50103847881)

### VT05 · AI RC 首次正式发布

2026-12-18，`stonesmoker` 批准控制仓的正式写入运行。GitHub Packages 已发布
私有包 `@vxturestudio/ai-framework@1.0.0-rc.0` 与
`@vxturestudio/ai-framework-server@1.0.0-rc.0`。两个包均使用 `rc` 标签。
归档 `17130455817` 绑定 FW `474d56f` 与 vxtpl `4e6d29b`，正式发布运行首次通过。

从 registry 独立下载的两份 tarball 均匹配封存的 SHA-256 与 registry
SHA-512，匿名下载被拒绝。新的 pnpm 消费者按精确版本从 registry 安装，
锁文件完整性一致，两包公开入口可加载。Server 精确依赖同版 Core，Core 的
DS peer 对应 `18.0.0-rc.0`。下一段为 vxtpl 开发分支采用正式双包，
挂载任务、恢复与附件授权接口，再做隔离启动验收。
[正式发布](https://github.com/vxture/framework-release-control/actions/runs/50103847881)

### VT05 · vxtpl 接入正式 AI RC

开发分支 #123 锁定已发布的 AI Core／Server `1.0.0-rc.0`。产品助手侧栏和
`/assistant` 共用 FW 会话控制及持久化 BFF，挂载任务提交、确认、取消、
快照、历史与原请求对账。默认逐项确认，普通对话可直发，技能始终确认。
运行复用现有 Atlas／Runos 权限与计量，已排队任务可显式执行，外部结果未知
由原请求恢复，保留已领取的执行记录。文本附件入 PostgreSQL，
按当前客户工作区、主体、部署与配置代际检查；单次最多 2 个 UTF-8 TXT／Markdown，
每个 4 KiB，服务角色不可更新、删除或改表。

开发提交 `5c84579` 的 Linux standalone 构建、250 项应用测试、五包 RC 审计、
15 表 DDL／Prisma 一致性及 CodeQL 通过。隔离 PostgreSQL 和本地样例模型验证
了真实应用路由、文件上传、确认前等待、执行结果写入、刷新及新标签页从历史
恢复、重复执行无再派发，走查桌面与 390px 侧栏。文本附件以外的接入、后台
调度、附件保留策略和真实平台复验仍开放。PR 的主干门禁要求稳定版依赖。
[产品 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123)
· [开发 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50116642014)
· [CodeQL](https://github.com/vxture/vx-agent-vxtpl/runs/154528229159)

### VT05／VT06 续批 · 服务端执行与模板复制验收

提交、确认和取消先写持久化回执，Next `after` 响应后唤醒同一客户范围的
有限队列。执行前复查会话、席位和技能权限，浏览器只读快照。隔离 PostgreSQL
实测排队回执返回后仅查询快照即可到达完成，重复提交保持同一任务和 revision。
本地合成会话的用量与正式计量隔离。进程重启后未领取任务保留显式唤醒入口，
独立运行的后台 worker 仍需可在请求外复核的执行授权。

以 `886b95c` 复制到 `ember-demo`。修正带连字符产品代号导致的
Framework 宿主标识错误，副本通过冻结安装、252 项测试和 15 表结构检查。
独立 PostgreSQL 数据库应用 9 份 DDL 并生成对应 AI 表。Windows standalone
追踪遭遇 symlink 权限限制，副本用普通构建启动，首页、门禁、工作、聊天、
协作、运营和健康检查均返回 200，助手存储在该预览中的无连接状态返回 503。
副本连接 PostgreSQL 的应用启动命令被自动审批策略拒绝，实际 vxtpl 的响应后
执行已用隔离数据库实测。开发分支 CI 的 Linux standalone 构建及 CodeQL 通过，
主干合入仍受稳定版门禁约束。
[产品 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123)
· [开发 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50210218925)

### VT05／VT06 续批 · 原任务号与重启验收

提交 `84f31bf` 在持久化助手调用上游之前写入“原执行任务号”，按产品代号
与 FW 运行号派生，经现有服务端聊天解析器传给 Atlas 和 Runos。用户请求体
不能指定该参数。5xx 后保留原任务号和结果待确认状态。协作画布从同一任务
读取最近的任务记录。历史任务沿用各自已记录的证据。

`ember-demo` 副本继续使用产品自己的 Prisma 适配器、两份已发布 AI RC、
隔离 PostgreSQL 和配置后的服务角色。五次独立进程运行验证了附件和已提交
回执在重启后可读，未领取任务由已有授权入口显式唤醒并只派发一次。另一次
运行在夹具上游入口退出，新进程读到相同的任务号和执行中状态，显式唤醒也
没有再次派发。另一主体无法读取原快照与附件。复跑脚本位于
`portals/app/scripts/verify-assistant-restart.mts`，本地结果位于副本
`output-vt06-assistant-restart.json`。

产品与副本各通过 252 项测试。产品严格类型检查、脚本类型检查、15 表
一致性、Linux standalone、CodeQL 和 Secret Scan 通过。面向主干的 PR
检查按现有规则拒绝 RC 组合。副本完整 Next＋数据库启动命令仍遭自动审批
检查拒绝，验收以宿主处理器与隔离数据库为范围，使用夹具上游。独立调度
需要可在请求外复核的执行授权。已领取任务的最终结论仍需要上游回执。
[产品 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123)
· [开发 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50239338807)
· [CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50239346315)

### VT05／VT06 续批 · 失败回执与生成器验收

`9f50c1b` 在助手任务记录中保留当前任务匹配的 Atlas 和 Runos 回执编号。
协作画布同时显示原执行任务号及已收到的回执。5xx 保持结果待确认，
错误正文和技能输出不写入该回执记录。测试覆盖缺失、畸形和错配的回执，
并复验了 `ember-demo` 的 PostgreSQL 重启及重复执行防护。

Atlas `GET /capability/logs` 支持 `taskId` 和 `requestId`，
Runos `GET /audit/calls` 和 `GET /audit/outcomes` 支持 `taskId`。
两者由运营权限保护。Runos 客户调用方的 `GET /v1/usage` 是汇总，
当前客户调用面尚无可用于自动回填单任务最终结论的接线，保留规划中。

补齐正式生成器遗漏的 `.node-version`。默认版和带 Emberstorm 版生成后
均通过 Node 24 和 DDL／Prisma 检查。提交 `4107f7b` 继续覆盖已切换到
空业务来源的副本二次生成，并将回归验收纳入现有 CI。提交 `1bf8c9d`
修复 DS 检查遗漏带下划线的合法 CSS 自定义属性。

`slate_ops` 由正式生成器创建，离线冻结安装、Prisma 生成、类型检查、
14 表一致性、223 项应用测试和二次生成通过。向本地 Next 发送 10 条请求，
首页、门禁、工作、助手、聊天和运营等 8 条返回 200。省略的挑战页返回
404，未配数据库的助手接口返回 503。HTTP 启动使用离线开发配置，
数据库重启证据来自另一个副本的助手宿主。

产品类型检查、253 项应用测试、Linux standalone、CodeQL 和 Secret Scan
通过。主干门禁要求稳定版组件。已回读正式 registry，FW App／AI 四包
目前均只有 `1.0.0-rc.0`，产品所用 DS 18 也仍为 RC。
[产品 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123)
· [开发 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50242954649)
· [CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50242963006)

### VT04 · 运营接入与客户验收

`/operations/integration` 复用已发布 FW 诊断页和统一运营外壳。运营 BFF 自动读取双端登记与签发配置、当前工作人员准入及员工目录。报告要求 `integration.read`，目录另由 Framework 检查 `members.read` 和平台 owner 资格。读证据前后复核身份、注册和本地授权，授权结果写入现有审计表。

`/platform-check` 进入时自动只读预检。计量同键回放、Atlas 路由、Atlas 指定模型与 Runos 样本从运营对应项进入独立客户验收入口，客户登录回跳保留验证位置。显式调用沿用登记账号、工作区和日限，成功回执按原范围、原 UTC 日恢复。C3 开通 ACK 验证、额度预留、绝对用量水位及 Atlas 嵌入／解析／重排标为规划中。

246 项测试通过。使用隔离签名 IdP、Redis 协议夹具和本地 PostgreSQL 验证客户会话拒绝、平台 owner 无本地授权、获权、撤权、目录读取和审计落库。Playwright 验证自动预检使用 GET，并走查运营到客户验收入口。真实平台验收仍需要独立环境和双端注册。运营配置变更、审计查询及缺执行器的核验仍有待办。下一开发批次为 VT05。[草稿 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123) · [开发分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50049013394)

### VT03 首批 · 首页、内容宽度与用户面板

开发分支 `/home` 使用已发布 FW 的工作首页区块，接入产品真实挑战历史，复用标题轮播和既有详情路径。挑战概况明确统计最近六次记录。首页不带业务导航。普通页面和带侧栏页面统一用 DS 内容容器，全宽对话画布保持独立布局。主题、密度、字号和宽度集中在用户面板。业务样例移除局部宽度选择。

本地 1920px 视口实测首页默认外框 1536px、内容 1440px、左右各 48px，窄档外框 1296px、内容 1200px，宽档受视口约束为 1920px 外框和 1824px 内容。390px 视口工作列表实测左右各 16px、无横向滚动，打开面板后同样成立。主题、密度、字号和宽度跨页及刷新后恢复。一次本地挑战通过现有开始和结束 API 写入开发存储，首页、工作列表与同一记录详情均成功读取。

实现见 [草稿 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123)。提交 `3c68a3f` 使用 DS 宽度档位在水合前应用保存值，检查最终 SSR 输出、三个保存值和无效值路径。245 项应用测试、类型检查和开发分支五个 CI 任务通过，含 Linux standalone 构建。Windows 本机验证临时关闭 standalone 后构建与启动，仓库配置已恢复。最终版本完成挑战回显与九条路由的启动复验。[开发分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50033901459)

### VT03 续批 · 双端门禁和应用 Header

`/`、`/gate` 和 `/operations` 消费 Framework 的公开入口或门禁。产品继续通过现有工作区及权益 API 决定客户准入。运营门禁保留 DS 的橙色提示和独立 favicon。运营准入后复用产品 Header 和 DS 用户面板，账号来源、退出与会话事件走运营路由。聊天恢复复用 Framework 状态文案与 DS Dialog，原工单范围检查和恢复按钮保留。客户登录回跳限制在客户页面。Framework 注册模式的回调错误导回所属端门禁，保留临时 Cookie 清理。

提交 `5d99c5d` 的 245 项应用测试、类型检查、CodeQL、Secret Scan 与 Linux standalone 构建通过。[草稿 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123) · [开发分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50039212125)

Windows 本机临时关闭 standalone 完成最终构建并恢复配置。隔离签名 IdP 和 Redis 夹具跑通运营回调、登录后外壳、跨端会话拒绝、撤销产品关联及中央会话撤销。开发启动走查 14 条页面和运营 favicon，浏览器验证客户取消登录、运营未配置提示及公开入口进入首页。运营的真实注册与生产主干采用仍随总体计划验收。`ProductHeader` 继续承担产品布局组合，FW/DS 提供已采用的门禁、首页、内容容器与用户面板组件。

## VT01实施

当前产品分支codex/vxtpl-af06-integration，基线edc96ba53d1c9e5fdd2ce347fde058f63e1f0c19，源于origin/main449e171并保留原两次提交和既有适配器改动。

- root engines改为Node >=24 <25，.node-version选择24；CI build/test和Docker builder/runner统一Node24。五个必需状态名与部署触发规则不改。
- 增加check:runtime，校验本地major、manifest、版本文件、CI build/test和容器镜像一致；原生测试覆盖runner降级、测试环境降级、错误本地major与manifest。
- 增加audit:framework，读取产品源码的真实FW导入、页面/接口数量、安装依赖和候选文件hash；不读取环境文件、凭证或数据库，候选导入与现役导入分别记录。
- 当前产品DS为^5.0.0，四FW包未安装，暂不进行全页破坏性替换。

### VT01验收结果

2026-12-16本批3项全部本地完成：基线清单、实际工具链迁移、产品验证；批内剩余0。六批已完成1批，仍5批待实施。

- 本地Node24.14.0，frozen lockfile安装通过，pnpm-lock.yaml字节未改；现有240项产品测试通过，行/分支/函数覆盖89.10/85.17/85.61%。
- 产品/共享包类型检查通过；运行版本契约和4项防降级测试通过；文档、占位符、端口、五个必需状态规则、SCA扫描配置一致性、11表DDL/Prisma一致性检查通过。未执行线上OSV或CI，不把静态SCA配置检查算成漏洞扫描通过。
- Windows next build已编译并生成11静态页，但standalone符号链接被系统EPERM拒绝。保留失败日志；没有改系统权限或关闭standalone。
- 通过产品正式Dockerfile在Linux完整构建并输出本地镜像，随后在network=none、无挂载、无端口映射的临时容器启动验证通过：Node24.24.0、UID100，健康和公共入口均200；测试容器已移除。
- 镜像ID：`sha256:a68c2102ec1a6be941445ecbac7ac1452d2f74dac2fcbdb3deac8f8019ac3cca`。这是未发布本地镜像，health如实标记dev/unknown，不代表生产构建来源或线上验收。
- 完整应用扫描为157份非测试源码、16页面、22接口，FW导入0。三份未挂载候选单独记录。旧99文件是限定范围历史盘点，不与全量157文件直接比较为增长。

[完整源码基线](62-vxtpl-source-baseline.json) · [VT01验证记录](62-vxtpl-vt01-evidence.json)。原始本地日志位于output/vt01，验证记录含SHA256。代码仍未提交，没有新CI、合并、发布、平台请求或数据库变更。

正式FW包仍未安装、DS仍^5.0.0，所以本批不能关闭M02正式依赖、AF06或S6-04实际采用。

## 与原计划的关系

VT02详情见[双端身份接线](63-vxtpl-vt02-identity.md)与[证据](63-vxtpl-vt02-evidence.json)。VT02不能仅因宿主和隔离候选完成就标记整体完成；六批仍5批未关闭，其中后续4批待实施。

2026-12-16续批补齐[客户切换和可信启动](64-vxtpl-vt02-customer-cutover.md)：实际客户认证/业务身份读取统一切换、Next跨bundle共享宿主与bootstrap生命周期、部署预检完成；260产品/4运行/12候选检查通过。正式包/生产启动装配和真实平台2项仍未关闭。

2026-12-17 的 [RP04 验收](68-rp03-framework-app-preparation.md#2026-12-17--rp04-vxtpl-开发分支采用已发布-rc)完成开发分支正式 registry 装配和 Next 启动核验。第 4 项剩稳定版进主干，第 5 项剩真实平台注册、登录、撤权和授权审计。VT02–VT06 共 5 批仍开放。

对应M01–M10：VT01=M01与M02工具链；VT02=M03/M04；VT03=M05/M06；VT04=平台接入与运营；VT05=M07/M08；VT06=M09/M10。原M02正式包依赖贯穿VT02–VT05，不因完成Node升级关闭。

Framework S0提案交付、EG01/S1–S5本地完成，S6仍4项。AF03/AF06/PF08/PF09与S6交叉，不新增相加。vxtpl六个实施批次是AF06/S6-04的分解，不是六项独立外部验收。
