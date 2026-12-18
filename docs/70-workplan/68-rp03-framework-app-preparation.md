# RP03 · FW App 两包发布准备

2026-12-16，DS 的三个 RC 已发布并验证。FW 草稿 [PR #22](https://github.com/VXTURESTUDIO/vxture-framework/pull/22)
在独立工作树归集已有的 Framework PR 栈和后续本地实现，便于面向只有初始
README 的 main 统一审阅。原分支及工作树保留。FW 开发依赖和 App、内部 AI
UI 的 DS peer 固定为 registry 的 `18.0.0-rc.0`。AF01 历史证据仍用原始
DS 17 安装验证。

发布工作流改为读取同一 main 的成功演练产物，复核演练、审批、验收、通道和
包组。保护查询使用本仓只读 Secret，提交检查查询使用短期工作流令牌。
本地通过冻结安装、仓库守卫、408 项源码（含 72 项发布策略）、62 项 React、
两个 App tarball 隔离验证、12 项 vxtpl 实际适配测试和依赖审计。
App tarball 用当前私有 0.0.0 manifest 打包，`1.0.0-rc.0` 仍是候选版本。

首轮 [PR CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49800464811)
暴露 AF03 历史快照定位和 PF07 现行 C3 回执测试兼容问题，结果保留。AF03 改用
原始 FW 提交与对应 DS，PF07 分别验证限时调用、先失效再确认以及当前回执格式。
[第二轮 CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49802101208)
确认 AF03 和 PF07 通过，AF02 的打包校验需要接受带连字符的模块文件名。修正后本地
通过真实打包、浏览器、严格类型及负例检查。
[第三轮 CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49803007613)
确认 AF02 通过。后续本地修正 AI 浏览器验收的视口、焦点与 DS 尺寸 token，
AF04、AF05 本地和远端通过。第四轮远端在 AF06 的 PostgreSQL 临时进程重启时
失败。改为等待最终进程开始监听 TCP 后，本地五项 PostgreSQL、六项适配和十项
证据负例通过。提交 `7d6e3ec4e0efa299edbe36c9514a82cb5cf2750f` 的
[CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49808553224)
通过 AF02–AF06，推进到 PF05 的旧组件断言失败。提交
`a949015461437c1b82aefba0e018937683482848` 的
[CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49813756600)
再次通过 AF03 历史快照，PF05 打包样例仍引用已移除的侧栏属性。门禁本地样例进入
运营端时还传入了客户首页 URI，触发 FW 的平面校验。PF06 更新未知值断言后，本地
通过 16 项资源集成、打包浏览器矩阵及 6 项证据负例。

[CI 49817350946](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49817350946)
进一步跑完 PF05 的 24 个外壳组合和 27 个显示偏好组合，在安全区检查时仍查询了
内层内容，后续已改为验证 DS 管理的外层安全区。修复了 640–1535px 导航
同时隐藏，并把门禁证据由写死总数改为严格比对两端状态、尺寸和语言组合。
开发展示站的生产构建改用锁定的 DS 包。Windows C 盘满和隔离站跨盘路径失败
均保留日志，当前包安装路径已验证在 D 盘可用。

[CI 49819203913](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49819203913)
通过安全区与搜索、折叠菜单操作，停在切换平面后的宽度偏好恢复。样例已接入产品
宿主用的 `AppPreferencesProvider` 和分平面存储，现补测真实恢复。
提交 `923a8ed844eb43fda571911618a784e7e7a57c65` 的
[CI 49821506979](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49821506979)
通过 PF05 外壳（24 个外壳组合、27 个偏好组合）和 PF06 资源，停在展示站
AI 样例入口。生产测试现先恢复桌面视口，再验证 AI 本地样本 HTTP 接口在生产
返回 404，同时保留 AF05 的隔离审批及实际 SQLite HTTP 验证。
提交 `8e858f509e44ee8ba156c142b9e5db29fc82fb9b` 的
[CI 49823887098](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49823887098)
已通过外壳、资源、展示站、PF07 写入浏览器和 PF03/PF04 身份浏览器。PF03 证据
校验器未登记已执行的第 17 个场景，即客户中央撤权后拒绝会话读取和回调落库。
提交 `33f628dbe51cfccb2a3a0ba1f6fa103b7c5056dc` 将其纳入必检清单。
本地用新打包产物通过 17 个签名模拟身份服务与真实 Redis 场景、10 项 Chromium
验收及 6 项篡改拒绝检查。
[CI 49828151029](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49828151029)
已通过全量质量门禁，含 PF03 证据、PF04 证据及 192 个门禁浏览器组合。
产物为 `pf01-boundary-evidence`（17014957114）和 `af03-candidate-evidence`
（17014492794）。之前隔离安装的 240 秒超时记录继续保留。

已用确切 FW 提交 `33f628dbe51cfccb2a3a0ba1f6fa103b7c5056dc`
和 vxtpl 合入提交 `3ebaa8e46697281ecd87e06495b00759ac323e2c`
执行本地 RC 验证，五类证据通过。索引 `output/release/acceptance.json` 的
SHA-256 为 `cd3a1b9942b5237b777865e6149a3077031a14413e3559368d24aa40e26fd4bd`。
正式 RC 验收须在私有、受保护的 FW main 重新执行。

本地复验通过 408 项源码、62 项 React、两个隔离 App 包、192 个门禁状态／视口／
语言组合、27 个门禁显示偏好组合与 22 项生产展示站浏览器检查。门禁及展示证据
均通过摘要核验。生产展示使用正式 DS RC，原有 AF05 HTTP 写入留在隔离样例。

[vxtpl PR #115](https://github.com/vxture/vx-agent-vxtpl/pull/115) 补入正式验收
所需的 13 个适配及测试输入。首次远端审计发现 cross-spawn 和 semver 的传递
依赖版本需要升级。CodeQL 随后标记草稿命名空间的散列经过用户对象投影，现改为
直接使用已验证的主体及工作区字段。最终候选 `0fcc15bcee5a6dcbffe2b1900df6935961be839f`
通过构建、测试、OSV、Gitleaks 与 CodeQL，随后通过受保护的 PR 流程合入为
`3ebaa8e46697281ecd87e06495b00759ac323e2c`。
[主分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49811260755)、
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49811260701)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49811260920) 均通过。
独立工作树以该合入提交重新用最新 FW 隔离候选包通过 12 项实际适配验证。
本轮五类本地 RC 验收使用此提交作为 `vxtpl_sha`。

GitHub API 实测 VXTURESTUDIO 为 Free，私有 main 未受保护且保护读取返回 403，
`package-release` 的保护规则为空并允许管理员绕过。
GitHub 官方说明 Free、Pro 和 Team 的 required reviewers 仅适用于公开仓。
仍需让私有仓同时具备主干保护与原生发布审批，再配置 `FW_RELEASE_AUDIT_TOKEN`、
合入受审源码及 RC 版本准备、跑同一 main 提交的 CI、`rc-validation` 和演练，
交给维护者在 GitHub 发布环境审批。聊天内审批用于推进本轮源码和批次工作。
FW App 两包仍为私有 `0.0.0` 源码，候选版本同为 `1.0.0-rc.0`。
RP04 将安装正式 registry 包，核对包组与锁文件完整性，再做产品验收。
RP04 组合检查本地 14 项通过，当前依赖严格审计仍返回 `ready: false`。
[vxtpl PR #117](https://github.com/vxture/vx-agent-vxtpl/pull/117) 从当前主分支
单独提取 Node 24 前置改动，统一版本文件、根 manifest、CI 构建与测试以及容器
构建和运行。提交 `1897735ecf1f51fd7c64eebbfae1c102fc7266b7` 本地运行契约和
4 项检查通过。Linux 镜像使用 Node 24.24.0、UID 100，断网启动时健康接口、入口
各返回 200。[PR CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49829581367)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49829581229) 和
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49829580996) 通过，
普通 squash 合入为 `ac76589428b5c8328849de8d0f1c5ea1aa60ffb9`。
[主分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49831044581)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49831044491) 和
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49831044572) 均通过。
与合入提交源码树一致的 PR 分支也通过最新 FW 包的 12 项实际适配测试。
正式 FW 包依赖、身份运行模式和生产部署仍待后续批次。

[vxtpl PR #118](https://github.com/vxture/vx-agent-vxtpl/pull/118) 新增
`audit:cohort` 和 `@vxturestudio` 的 GitHub Packages 路由。正式采用前检查
精确版本、指向同包同版本的下载地址、SHA-512 锁定、实际 pnpm 安装位置、
DS peer 与 server 对 core 的版本约束。main 的 CI 在申报 FW 包后要求稳定组合，
开发接入分支可以显式核验 RC。当前产品还没有 FW 依赖，CI 跳过采用检查，
显式严格检查返回 `ready: false`。本地 20 项组合测试和 4 项运行契约测试通过。
[PR CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49837714121)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49837713917) 和
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49837714214) 通过，
受保护合入为 `d3d1ec71491dd54bcdc7eeeabdde60b1740091ed`。
[主分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49838128202)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49838128056) 和
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49838128216)
均通过。合入前后产品运行依赖与锁文件无差异。

## 2026-12-17 · 正式 DS 与 FW App 候选组装验证

以 FW PR22 的 `33f628dbe51cfccb2a3a0ba1f6fa103b7c5056dc` 构建 App 的两份
`1.0.0-rc.0` 候选 tarball。仅在独立目录应用候选 manifest，校验 server
对 App 的精确版本、公开导出及包内容。该目录从 GitHub Packages 安装已发布的
DS tokens `6.1.0-rc.0`、UI `15.0.0-rc.0`、system `18.0.0-rc.0`，
三个 SHA-512 与注册表和 FW 锁文件一致。在该组合上，vxtpl 主分支
`d3d1ec71491dd54bcdc7eeeabdde60b1740091ed` 的 12 项适配验证、FW 外壳 SSR
及 server 入口加载通过。可在受保护主干上的正式验收使用这个 vxtpl 提交。

证据目录 `D:/MyWebSite/vxture/_codex-fw-rp03-cache/registry-ds-app-FQfmI6`。
`report.json` SHA-256 `02a2f549367154746c4ccbbf81fa911871f22196928e6c989078857255b86882`。
首次脚本启动因缺少 pnpm 脚本环境停止，使用固定 pnpm 10.30.3 的独立启动目录后
通过。此证据记录本地安装，正式演练产物须由受保护主干工作流生成。

再次读回 GitHub：组织仍为 Free，FW private main 的保护查询返回 HTTP 403，
发布环境仍无审核人，`FW_RELEASE_AUDIT_TOKEN` 尚未配置。等待组织开通同时支持
私有主分支保护和环境人工审批的能力，再执行已经批准的单人维护配置。

维护者确认由本人审核。PR22 已从草稿转为待审，审核目标为
`33f628dbe51cfccb2a3a0ba1f6fa103b7c5056dc`，当前 quality-gate 和
AF03 检查通过。维护者也是 PR 作者，单人维护模式允许先检查文件与证据，
可用 PR 评论记录审核意见。发布确认由维护者在环境审批时执行。PR22
仍开放，合入前须确认私有主分支保护和发布环境审核规则。

## 2026-12-17 · 发布源码审核

针对 PR22 的发布工作流、策略、包与验收证据边界完成审核，并提交
`9fcbb19271e6af23656654874831ae149699cd25`。RC 验收先获取 vxtpl 的 main
历史，只接受主分支第一父链上经过合入的提交。DS 读取凭证只用于依赖安装。
正式验收、演练和发布仅在受保护 FW main 可运行，发布预检复核禁止强推和 PR
绕过。仓库守卫、74 项发布测试和四个实际 tarball 检查通过，Git 历史检查实测
接受 vxtpl 主干合入版本并拒绝同一 PR 合入前的 head。
验收重跑还发现，生成的候选证据会留在 vxtpl 工作树中。提交
`5b2626ea724bad5925cd37dee0baa7f166317c8d` 将证据写到 FW 隔离目录，并在
适配器结束后复核 vxtpl SHA 和工作树。
[最新提交全量 CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49849785309)
通过，quality-gate 和 AF03 通过。
最新提交在不注入 DS 读取凭证的本地验证阶段通过五类 RC 验收，包含 vxtpl 主干
`d3d1ec71491dd54bcdc7eeeabdde60b1740091ed` 的 12 项适配。验收索引
SHA-256 `06c50e9d405a7ad7624f4cd7e38b1ca6422605849f5d0e41e660271b9b2b694b`。
本次是技术审核。正式发布仍由维护者在 GitHub 发布环境审批。

## 2026-12-17 · App RC 版本与打包演练

以 PR22 的 `5b2626ea724bad5925cd37dee0baa7f166317c8d` 导出完整隔离工作区，
只对 App 两份 manifest 应用拟议 `1.0.0-rc.0`，保留 server 源码中的
`workspace:*` 和当前发布策略。pnpm 10.30.3 冻结安装通过，锁文件 SHA-256
`f0a6ac75670c2dd8cebbecca9baaa0f4232f972ef0f98caa5b329251915450a7` 与原仓一致。
实际打包后，server 对 App 依赖转成精确 `1.0.0-rc.0`，App 的 DS peer 仍为
`18.0.0-rc.0`。两包通过 Node/RSC、SSR、类型和包内容验证，vxtpl 主分支
`d3d1ec71491dd54bcdc7eeeabdde60b1740091ed` 的 12 项适配在此版本下复验通过。
产物在 `D:/MyWebSite/vxture/_codex-fw-rp03-cache/app-rc-version-rehearsal-5b2626e/output/report.json`，
报告 SHA-256 `a395bbb16b399ce9a6eb45a42b8ed9dcc3ea458e13cbefe354bc108a87614ed7`。
正式版本变更待受保护 PR。复核时组织仍为 Free，FW main 保护返回 403，
发布环境无审核人。工作流尚未生成同主分支的正式演练产物。

## 2026-12-17 · VT02 部署预检

[vxtpl PR #119](https://github.com/vxture/vx-agent-vxtpl/pull/119) 落地
`pnpm audit:identity --strict`。预检复用产品的包组合和双端注册校验，报告
客户模式、Redis 地址语法和生产启动装配状态。输出仅含状态和检查名。
源 PR `7550e5baa1316a804ee18947146818d6e8011f87` 本地通过 27 项
运行、包组合和预检测试。未填部署配置的独立工作树实测 `ready: false`、
退出 1。应用路由、锁文件和部署配置无差异。
[PR CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49863059070)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49863059056) 和
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49863059195)
通过，受保护 squash 合入为 `0374394d8ace256b5ee55bf3033299b96879f7b1`。
[主分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49863554135)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49863554250) 和
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49863554276)
均通过。与合入提交源码树一致的检出使用 FW `5b2626e` 本地包通过 12 项适配验证。
正式包安装、生产启动装配与真实平台验收仍是 VT02 的两项待办。

## 2026-12-17 · VT02 身份启动 Redis 接线

[vxtpl PR #120](https://github.com/vxture/vx-agent-vxtpl/pull/120) 将注册身份的 Redis
连接交给产品宿主。双端共享连接、各用各的会话命名空间。启动先验证 Redis，
挂载失败时回滚已挂载平面并释放连接。断线重连重新验证认证和数据库，连接
中断时的 Lua 请求不自动重发。部署预检使用同一份 Redis 地址校验。

产品类型检查、应用测试、4 项身份预检和 24 项运行时与包组合测试通过。
使用 FW `5b2626e` 生成的两份 App `1.0.0-rc.0` 本地包，通过 13 项产品适配检查。
隔离 Redis 7 与实际 FW 包联合验证会话握手单次消费、跨平面隔离、撤销、缓存
条件更新、断线重连和启动清理。本地证据位于
`D:/MyWebSite/vxture/_codex-fw-rp03-cache/vxtpl-vt02-redis-evidence`。

[PR CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49867529922)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49867529938) 和
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49867530252) 均通过。
受保护 squash 合入为 `bf88ac4867fc409bbda0cd0af920020daa1914fc`，源码树与
已验收的 PR 一致。合入后的
[主分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49867897477)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49867897841) 和
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49867898253) 均通过。

现有 `local_authz.member` 以客户工作区和客户 subject 建立成员关系。生产 workforce
接入仍需产品级运营授权记录、资源范围和审计持久化。FW 主分支仍无保护，
`package-release` 仍缺审核人规则。生产启动装配和真实平台验收待完成。

## 2026-12-17 · VT02 运营授权与审计持久化

[vxtpl PR #121](https://github.com/vxture/vx-agent-vxtpl/pull/121) 补齐产品运营
授权表与权限决策审计。授权按产品、部署、环境、员工 subject、动作与具体
资源匹配。应用层只读授权，通过追加方式记录本地检查与 Framework 最终
判定。独立增量 `0004` 无初始授权，正式环境待通过 db-init 审批应用。

隔离 PostgreSQL 17 测试从空库初始化和从 `0003` 升级，客户成员数据保留。
验证平台 owner 无本地授权时拒绝、跨部署/环境/目标拒绝、撤权立即生效、
重新授权更换权限标识，以及运行账号不能改授权或读删审计。授权存储或审计
不可用时拒绝操作。验证报告
`D:/MyWebSite/vxture/_codex-fw-rp03-cache/vxtpl-vt02-workforce-evidence/postgres-validation.json`。
240 项产品测试、类型检查、13 张表 DDL/Prisma 校验及 14 项安装候选适配通过。
本地首次覆盖率写入遇到 C 盘空间不足，临时文件切到 D 盘后原命令通过。
[PR CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49874055337)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49874055485) 和
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49874055088) 通过。
受保护合入为 `b3f4aa092eed35a1c7fd7303166ead5d967db021`，合入源码树与
验收 PR 一致。[主分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49874580394)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49874580230) 和
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49874580297) 均通过。

仍需正式包、生产启动挂载、批准的真实授权记录与平台验收。产品权限管理写入、
审计查询页面及业务命令的事务围栏仍属后续产品接入。

## 2026-12-17 · VT02 双端路由接线

主干此前已有身份宿主与存储适配器。工作计划 63 和 64 中的实际路由改动
仍位于原工作树。本次从主干独立移植并复核，提交
[vxtpl PR #122](https://github.com/vxture/vx-agent-vxtpl/pull/122)。
运营认证和 BFF 进入独立 workforce 宿主，只有运营认证子路由跳过客户页面
中间件。客户登录、回调、退出、事件、后通道撤销及业务会话读取接入现有
部署开关。默认仍走现役客户 RP。正式 FW 依赖和生产启动仍待接线。

244 项产品测试、产品类型和 14 项安装候选适配通过。实际 Next 服务中，
注册模式但宿主未挂载的 15 个身份及准入请求返回 503/no-store，不写 Cookie，
健康端点返回 200。请求结果保存在
`D:/MyWebSite/vxture/_codex-fw-rp03-cache/vxtpl-vt02-route-evidence/http.json`。
[PR CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49950775179)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49950775199) 和
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49950775180) 通过。
受保护合入为 `43aaa3471b2d87743e84b8304c0d765ce172db7b`，复核源码树与 PR 一致。
[主分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49951080909)、
[CodeQL](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49951080994) 和
[Gitleaks](https://github.com/vxture/vx-agent-vxtpl/actions/runs/49951080987) 均通过。

## 2026-12-17 · RP03 FW 私有仓发布阻断与恢复顺序

已从 GitHub 复核，`stonesmoker` 是组织管理员并具备 FW 仓 admin 权限，
组织 `VXTURESTUDIO` 为 Free，FW 为私有仓。经典分支保护和 ruleset API
均返回 403。当前 `main` 为引导提交 `cf406fa1a28d941fd9901b6690a6ec883b4fd138`，
`protected=false`。发布环境存在，审核规则为空、管理员可绕过、未限制部署分支。
仓库 Actions Secrets 清单未登记 `FW_RELEASE_AUDIT_TOKEN`。

GitHub Team 支持私有分支保护。保留私有仓且使用 GitHub Actions 原生
Required reviewers 需要 GitHub Enterprise Cloud。套餐按现有组织升级，
然后以 GitHub 仓库 API 和发布校验器的读回结果确认能力。
[私有分支保护](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) ·
[发布环境套餐限制](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments#required-reviewers) ·
[组织账单入口](https://github.com/organizations/VXTURESTUDIO/settings/billing)

1. 在 FW `main` 配置必须经 PR、`quality-gate` 必须通过并要求分支最新、
   0 个强制 PR 审查、保护适用于管理员、禁止强推、禁止删除、无 PR 绕过主体。
2. 在 `package-release` 配置 Required reviewers 仅为 `stonesmoker`
   （163819449），允许唯一维护者审批自己发起的工作流，关闭管理员绕过，
   仅受保护分支可发布。用生产审批校验器的相同规则读回。
3. 增加只限 FW 仓的 `FW_RELEASE_AUDIT_TOKEN`。按设计只给 Administration、
   Actions、Contents、Pull requests 和默认 Metadata 读取权限。使用短期
   workflow token 读取 Check runs。发布包写权限仅在已审批发布 job 中授予。
4. 以最新检查通过的 PR22 精确 head 走受保护合入。正式 App RC 版本
   `1.0.0-rc.0` 和 RC readiness 仍需进入受审源码。当前两个 App 源
   manifest 仍为 private / 0.0.0。用最终主分支提交验证五类 RC 证据，
   再在同一提交上准备 dry-run、由维护者审批并发布同一份产物。
   候选源码选择使用已经合入 vxtpl main 的 `43aaa3471b2d87743e84b8304c0d765ce172db7b`，
   正式运行前复核该提交仍在 main 第一父链。
5. 核对两个 npm 包的私有可见性、`rc` 标签、完整性与 vxtpl 的 registry 读取，
   再推进 RP04 精确锁包。RP03 的 RC 验收与正式发布都要求受保护的远端主分支。

套餐尚未开通，当前只读核验未触发合入或发布。FW PR22 仍开放，精确源码头
`5b2626ea724bad5925cd37dee0baa7f166317c8d` 的 quality-gate 与 AF03 已通过。

## 2026-12-17 · RP03 Free 私有仓独立发布原型

继续评估 Free 路径，将原生人工审批放到独立公开控制仓，FW 源和包保持私有。
这条方案已写入平台 product_260 §12.2 的本地试行草案。用 DS 公开仓实测到
protected branch policy、原生 required reviewers 和管理员不得绕过均能配置。
公开控制仓拟仅保留工作流和验证器，形成 SHA、版本、run ID、artifact ID
及摘要的审批记录。发布工作流不执行 FW 提供的脚本，也不公开产物或源码。

隔离原型使用真实 App 两份 `1.0.0-rc.0` tarball 和合成 GitHub 元数据通过，
拒绝 13 项异常。GitHub 实测 FW main 的引导提交没有合入 PR。PR22 的
现有 CI 是 PR head 运行，不能当作 main CI。验证器和报告位于
`D:/MyWebSite/vxture/_codex-fw-rp03-cache/fw-free-release-prototype`。

GitHub Packages npm 需要实测写权限隔离。两个现有 manifest 会链接 FW，
必须核对组织继承与包 Actions 访问，确认 FW 和控制仓常规 workflow token
都无法写包，审批环境凭证具备所需权限。尚未创建公开仓、添加凭证、改远程
保护或发布。下一步用批准建立的控制仓验证原生审批，再做隔离的 registry
验证。采用前保持现行发布门禁。

## 2026-12-17 · RP03 vxture 公开控制仓与人工审批冒烟

按 owner 指定创建 [vxture/framework-release-control](https://github.com/vxture/framework-release-control)。
读回确认 public、`main` 必须经 PR、强制最新 `quality-gate`、0 个强制 PR 审查、
应用于管理员、禁止强推和删除。读回 `package-release` 仅受保护分支可用，
审核人为 stonesmoker（163819449），允许发起人审批，关闭管理员绕过。

[控制仓 PR #1](https://github.com/vxture/framework-release-control/pull/1)
通过检查并合入 `c5410cf533711f68c40a4149deb474f096b12c38`。
[审批冒烟运行](https://github.com/vxture/framework-release-control/actions/runs/49958060742)
在精确 main 上通过 `quality-gate`，发布环境 job 进入 `waiting`，远端
`pending_deployments` 返回 stonesmoker 可审批。冒烟工作流只输出固定文本，
无凭证、无私有源码或产物、无包写权限。控制仓 repo 和环境 secrets 清单为空。
批准后核对 job 成功，再继续验证跨组织私有产物读取和 registry 写权限隔离。
FW 源码仓仍私有，正式发布待后续验收。

## 2026-12-17 · RP03 人工审批通过与私有产物读取检查

GitHub 原始审批记录确认 `stonesmoker` 批准了
[无凭证冒烟](https://github.com/vxture/framework-release-control/actions/runs/49958060742)，
审批后的环境任务成功。控制仓 [PR #2](https://github.com/vxture/framework-release-control/pull/2)
添加真实私有产物只读检查，合入 `a12c1add017e4c4e07c9fb13d841bac492794788`，
PR 和主分支检查通过。3 项验证器回归覆盖正常读取、控制仓 token 意外可读、
错误来源与篡改内容。本地用维护者现有凭证读取真实 FW artifact 并逐字节核验摘要。
本地凭证没有交给公开控制仓。

后续 [跨组织只读运行](https://github.com/vxture/framework-release-control/actions/runs/49959300732)
在 GitHub 环境审批之后比较普通 workflow token 与专用只读凭证。地址、运行 ID、
产物 ID 与哈希通过环境 secret `FW_ARTIFACT_PROBE` 注入。只缺环境 secret
`FW_ARTIFACT_READ_TOKEN`，其凭证只限 VXTURESTUDIO/vxture-framework 的
Actions Read 与默认 Metadata Read。必须先配凭证，再审批该运行。
常规工作流无法写私有包、批准后的写入与私有性仍须单独实测。

## 2026-12-17 · RP03 FW 私有 App RC 预审产物

[FW PR #23](https://github.com/VXTURESTUDIO/vxture-framework/pull/23) 以 PR22 为
基线，新增只读私有预审打包流程。从仓内版本提案构建独立 tarball，用正式
DS RC 和指定 vxtpl main 提交安装验证 14 项产品适配。上传范围只含两份包、
版本、精确源码摘要、产品 SHA 与各包哈希。审核清单显式标记不可用于正式
发布，保留 FW 当前发布策略与源包版本。流程无包写权限。

本地验证通过 74 项发布测试、仓库检查和两份真实包安装。首次直接 pnpm exec
启动缺少 pin 所需运行上下文，已改用 pnpm package script 并重跑通过。
FW 主分支、PR22 和正式发布门禁仍待后续步骤。

[私有预审 CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49960609576)
成功，验收源码为 PR 合并检出 `4d1814e2c8be36d7b572f096905dc6c738376919`，
精确产品源码为 `43aaa3471b2d87743e84b8304c0d765ce172db7b`。私有产物 ID
`17073802104`，归档 SHA-256 `580067ce69c8ed6ca92acd7cef99694cb0e646e8fe05b84c594cd8523cc5ff66`。
独立下载后验证恰有两份 tarball 和审查清单，两包 SHA-256 与清单一致。
控制仓等待运行仍使用此前的私有读取测试夹具，待环境 Secret 生效。

## 2026-12-17 · RP03 控制仓正式产物校验与读取测试缺项

[控制仓 PR #3](https://github.com/vxture/framework-release-control/pull/3) 合入
`4b766e4b8fdab81cb9352b50e56c5407a21abe38`，
[主分支检查](https://github.com/vxture/framework-release-control/actions/runs/49961612740) 通过。
校验器核对 FW 当前 main 的唯一合入 PR、确切 CI 和准备运行、不可变压缩包、
验收摘要与 App 两包的实际内容。拒绝 PR 预审包、错误 CI、替换文件、本地依赖
和公开包发布配置。7 组测试通过。下载的真实预审包用原清单被拒绝，改用本地
合成正式格式的清单时两份 tarball 校验通过。该校验模块尚未接发布工作流。

[跨组织读取试验](https://github.com/vxture/framework-release-control/actions/runs/49959300732)
在 stonesmoker 审批后失败。日志显示 `FW_ARTIFACT_READ_TOKEN` 为空，控制仓
环境只有 `FW_ARTIFACT_PROBE`，私有产物仍未过期。待专用 Actions Read 凭证放入
`package-release` 后重跑，再由维护者审批。当前组织 npm 包列表为空，因此正式包的
Actions 写权限隔离尚无实测；首次发布前仍需明确关闭对 FW 源仓的包权限继承。

## 2026-12-17 · RP03 FW 只读凭证已配置

控制仓 `package-release` 已保存 `FW_ARTIFACT_READ_TOKEN`，并通过 GitHub API
读回 Secret 名称。Fine-grained PAT 仅选 `VXTURESTUDIO/vxture-framework`，
权限为 Actions Read 和默认 Metadata Read，有效期至 2027-01-16。
[新只读测试](https://github.com/vxture/framework-release-control/actions/runs/49964530745)
已在控制仓 main `4b766e4b8fdab81cb9352b50e56c5407a21abe38` 发起，GitHub 返回
`waiting`，审核人 stonesmoker。测试验证私有产物读取和摘要，无包写权限。

## 2026-12-17 · RP03 跨组织读取通过与写权限演练准备

[只读测试](https://github.com/vxture/framework-release-control/actions/runs/49964530745)
经 stonesmoker 审批后成功。运行日志确认，普通控制仓 workflow token 收到
拒绝，FW 仓级只读凭证成功下载私有 artifact，归档 SHA-256 与 GitHub 记录一致。

读取 VXTURESTUDIO Packages 设置，当前只允许新建私有包，`Inherit access
from source repository` 默认开启。FW 两个 App manifest 都关联 FW 仓。
组织公开和内部包创建均关闭，当前组织 npm 包列表为空。

已本地打包私有权限演练用的
`@vxturestudio/fw-release-control-canary@0.0.1-rc.0`。它只含合成 README
和 manifest，无源码、脚本及依赖，保留 FW 仓关联以复现真实发包条件。
SHA-256 `f4d09c09614dbba905f4b8128979e03b586213c96aa8e34d5bc4f110a0072082`。
产物位于 `D:/MyWebSite/vxture/_codex-fw-rp03-cache/fw-registry-isolation-canary`。

写权限试验顺序为关闭组织对新包的自动权限继承，经控制仓人工审批发布合成包，
读回私有可见性和 Actions 访问，再分别以两仓常规 workflow token 验证无法写入
该测试包的新版本。正式包在这些条件通过后独立验收。组织开关覆盖所有未来新增的
Container、npm、RubyGems 和 NuGet 包，须由 owner 确认此范围，才能应用。
审批发布还需独立写凭证。当前未保存写凭证，未改组织设置或发布测试包。

## 2026-12-17 · RP03 关闭包权限继承并准备受审写入试验

Owner 确认后，已在 VXTURESTUDIO 组织 Packages 设置关闭
`Inherit access from source repository`。GitHub 保存成功，刷新后复核为关闭。

[控制仓 PR #4](https://github.com/vxture/framework-release-control/pull/4) 将合成包发布
及控制仓 workflow token 的写入拒绝检查合入 main
`bcd646704a3556eec39d23b6176093049c1108b9`。
[主分支 CI](https://github.com/vxture/framework-release-control/actions/runs/49967077952) 通过。
已配置独立 `registry-canary` 环境，仅受保护分支、审核人 stonesmoker、管理员不可绕过。
该环境等待短期 classic PAT `FW_CANARY_PACKAGES_TOKEN`，权限限 GitHub Packages 的
`write:packages`（含 read），无 repo 或 delete:packages。测试包未发布，FW 仓令牌
的拒绝测试将在合成包存在后完成。

## 2026-12-17 · RP03 合成包演练令牌与审批

获授权后通过内置浏览器创建 7 天的 classic PAT，仅 `write:packages`
和自动包含的 `read:packages`。GitHub 页面复核无 `repo` 和
`delete:packages`。已保存到控制仓 `registry-canary` 环境的
`FW_CANARY_PACKAGES_TOKEN`，GitHub API 读回确认。
[合成包运行](https://github.com/vxture/framework-release-control/actions/runs/49969153993)
已在受保护 main 上发起，等 stonesmoker 审批。

## 2026-12-17 · RP03 私有合成包写入结果

stonesmoker 审批后，`0.0.1-rc.0` 已成功写入。原运行后置检查仅接受匿名
API 404，GitHub 实际返回 401，导致控制仓拒绝测试跳过。管理员 API 复核
包为 private、关联 FW 源仓、仅有一个版本。npm registry 的 SHA-512 与
本地重新打包匹配，匿名请求该 tarball 返回 401。

[FW PR #24 运行](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49970761563)
使用仅有 packages:write job 权限的源码仓 workflow token 试写测试版本，
GitHub Packages 拒绝。源仓 PR 保留为草稿测试证据。
[控制仓 PR #5](https://github.com/vxture/framework-release-control/pull/5) 修正
匿名下载判定和已发布版本复核，合入 `a2677561ba12886d85487e86c426518cdb278c74`。
独立 [控制仓拒绝测试](https://github.com/vxture/framework-release-control/actions/runs/49971202768)
选择已验证的合成包，不调用需审批的首次发布任务。
该运行成功，控制仓 packages:write workflow token 被拒绝。拒绝测试完成后
管理员 API 复核合成包仍为 private，唯一版本仍是 `0.0.1-rc.0`。
正式 App 两包未发布，发布端仍待接通 FW 精确主干的正式验收和包产物。

## 2026-12-17 · RP03 FW 主干 App RC 准备流程

[FW PR #25](https://github.com/VXTURESTUDIO/vxture-framework/pull/25) 以私有预审
PR #23 为基线，添加 `prepare-app-rc`。专用工作流只允许私有 FW main，
在开始及打包后核对唯一合入 PR、同提交 CI、指定 RC 验收运行和 attempt。
用现有准备脚本打包，输出供控制仓接收的 `fw-app-rc-<SHA>`。CI 和打包
工作流没有 registry 写权。AI/stable 仍沿用各自既有保护。

75 项本地发布测试、仓库检查通过。API 夹具通过正常路径，并验证无合入 PR、
验收重跑和 main 漂移都会失败。真实 GitHub API 也确认引导提交缺少合入 PR，
预检退出失败。初次远程 AF03 发现叠加 PR 浅检出缺历史提交。补齐检出后发现
旧 DS 与当前 FW 样例的导出不匹配，因此该叠加链改用与 FW main 一致的历史
FW 和 DS 组合，quality-gate 继续验证实际改动。最新 PR head
`081bb8409af42a4b67e51d5390fcdeaaf3a8c5b1`。
[远程 PR CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49974680638)
的 quality-gate 和 AF03 均通过。PR #25 保留为草稿，尚未进入 FW main，
正式 RC 准备任务尚未在真实 main 上执行。
FW 源包版本和就绪策略依然处于原状态。受审 RC 版本提交、真正主干验收、
控制仓正式发布工作流，以及正式写凭证和版本审批仍是后续步骤。

## 2026-12-17 · RP03 控制仓正式 App RC 只读验收

[控制仓 PR #6](https://github.com/vxture/framework-release-control/pull/6)
合入受保护 main `f23428b9353f5787a30862a64860040a0c016fc9`。
`verify-app-rc` 已启用，审批绑定私有请求 SHA-256。审批后核对 FW 当前 main、
维护者合入 PR、精确 CI、验收和准备运行的 attempt，随后在内存核验归档、
五类验收摘要和 App 两包。读后再检查主干及运行 attempt。工作流只记录固定
摘要结论，无 registry 写权限或私有产物上传。

9 组测试及 [主分支 CI](https://github.com/vxture/framework-release-control/actions/runs/49978755151)
通过。实际 FW PR23 预审包被正式归档检查拒绝。初次 Sonar 因目录匹配和
字符串排序规则未通过，改用明确的文件清单检查后通过。

正式运行待 FW 受审版本、主干验收与正式包产物。控制仓需以下环境 Secrets：
绑定归档与验收摘要的 `FW_APP_RC_REQUEST`，以及只限 FW 仓的
`FW_RELEASE_PROVENANCE_TOKEN`（Actions、Contents、Pull requests Read）。
已用于冒烟的 `FW_ARTIFACT_READ_TOKEN` 只有 Actions Read。未发起空凭证或空输入
的测试，App RC 正式发布和 RP04 仍开放。

## 2026-12-17 · RP03 汇总 FW 主线 PR 与 App RC 源码版本

将 PR #23 的私有预审和 PR #25 的主干准备工作一并快进到
[FW PR #22](https://github.com/VXTURESTUDIO/vxture-framework/pull/22)，
新 head `58065115b52770efe4bc0c40c336b8164005af67`。App 两份源码 manifest
固定为 `1.0.0-rc.0`，server 继续通过 `workspace:*` 在打包时解析为精确
core 版本。DS peer 为 `18.0.0-rc.0`，锁文件无字节差异。
`release-candidate.json` 记录 `source-prepared`，并由仓库校验器核对实际版本、
DS peer 和可打包状态。它不变更实际 registry 可见性。AI 两包仍在 bootstrap，
release policy 的就绪标记仍为 planned。76 项发布测试和仓库检查通过。

该精确 head 的本地 `release:validate-rc` 通过五类工程验收，产品固定到
`43aaa3471b2d87743e84b8304c0d765ce172db7b`，14 项适配通过。证据索引
SHA-256 `6a91887cb3d4b5da23fb10b2836ef25bdceb0824b8659cacf27ad83eeb818043`。
[GitHub 私有预审](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49987276392)
的合并检出 `ccd144681afaf2cc744ff9fddd51558f30e85bf5` 同样通过 14 项适配，
私有归档 ID `17085541973`，下载后两包 SHA-256 与清单一致。
[PR #22 完整 CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49987276390)
在 `58065115b52770efe4bc0c40c336b8164005af67` 成功，AF03 和 quality-gate 均通过。

正式发布控制仓新路径仍需完成试行验收与其启用规则。当前 FW main 为
未保护的引导提交。PR #22 的汇总只更新审查分支，正式产物仍须从合入后的
main 重新验收与打包。平台 §12.2 草案补列先合入并做只读验收、后启用正式
写入的分阶段方案，待 owner 确认第一步。

| 批次 | 当前状态 |
| --- | --- |
| RP01、RP02 | 完成 |
| RP03 | FW PR22 全量 CI 和五类本地 RC 证据通过，受保护合入、正式验收和发布仍开放 |
| RP04 | Node 24 和包组合门禁已合入，等待正式 FW App 包后锁定 vxtpl 组合并验收 |
| VT01 | 本地完成 |
| VT02 | 3/5，正式采用与真实平台待验 |
| VT03–VT06 | 四批待实施 |
| S0 | 架构已交付 |
| S1–S5、EG01 | 本地完成 |
| S6 | 剩四项：真实平台、正式采用、视觉验收、CI 与发布审批 |
| AF03／AF06／PF08／PF09 | 仍开放，与上表重叠 |

发布与采用剩 2 批，产品实施剩 5 批。

## 2026-12-17 · RP03 FW 主干验收与私有打包修复

Owner 确认第一阶段后，[FW PR #22](https://github.com/VXTURESTUDIO/vxture-framework/pull/22)
以审核 head `58065115b52770efe4bc0c40c336b8164005af67` squash 合入 Free 私有
main。GitHub 合入人记录为 stonesmoker。合入后提交
`6692780a8facfcb93f16ce6aeeb23920ba94213e` 的 Git 树与审核 head 相同。
平台 product_260 §12.2 草稿记录该确认，只涵盖合入、只读验收和准备。
[FW 主干 CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49989555171)
已通过 AF03 与 quality-gate。同提交准备预检也通过实际 GitHub API 的来源检查。

[主干只读 RC 验收](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49989649126)
第 1 次执行成功，精确绑定该 FW 提交、`rc/app` 与 vxtpl
`43aaa3471b2d87743e84b8304c0d765ce172db7b`。私有归档 ID `17085454925`。
下载归档 SHA-256 `7c014160445c392177612d97378e66ad15e62305f9c2f146833d3c1d12787375`
与 GitHub 一致。重新从相同源码树计算源码摘要，核对全部五类验收和索引内 12 个文件的哈希。验收记录规范化摘要
`dbf84c17ba79f85a1623aa750b28bdee9d1714fa09963f26533a5f2549265826`。
`acceptance.json` 文件 SHA-256
`41c73f6b610205e9647dd3e5a1cb8cfa91a71124141f207b82044fa8d6fb2abd`。
已安装候选包上的 vxtpl 适配器通过 14 项检查，类型验证无源码别名。正式产品采用、
真实平台、Figma 和用户视觉验收仍在后续验收范围。

查明主干 `prepare-app-rc` 调用了要求 release policy 为 `ready` 的原生准备入口，
而当前策略为 `planned`。未调高就绪标记。已开
[FW 草稿 PR #26](https://github.com/VXTURESTUDIO/vxture-framework/pull/26) 修正。
只读准备任务核对专用工作流、App RC 通道和包组、包版本、同一主干的合入 PR、
CI、验收记录和产物哈希。原生发布继续执行其就绪策略和人工审批保护。
本地冻结依赖安装、仓库检查、源码测试、77 项发布测试、真实 pnpm 打包均通过。
CLI 复核原生 App RC 在 planned 状态拒绝，本地调用专用参数也被拒绝。
初次 PR CI 被后续提交取代。用控制仓受保护 main 上的实际校验器复核时，
发现归档中的 `candidate-host.log` 未列入验收索引，控制仓拒绝 13 个文件对
12 个索引项的归档。已在验收生成器中登记该日志及哈希。PR #26 最新 head
`cbed6130816dd0859cab25d5322bdd652c9c7868`，
[新一轮 PR CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49991425885)
第 1 次执行通过 AF03 与 quality-gate。GitHub 确认为可合入草稿，待维护者确认。同一 head 的本地 `release:validate-rc` 重新通过
五类证据和 14 项候选适配。验收摘要
`89f9e46cf932ad45abd29d948a2315b168d19f39a25dcaf1cf90f88b33dbc3d9`。
控制仓 `f23428b` 的验收校验器核对全部 13 个文件，日志哈希篡改与新增
未登记文件均被拒绝。该证据来自 PR 本地检出，正式准备仍须在合入后重新验收。

合入修复后在新 main 重跑 CI 和 App RC，生成私有 App 双包归档，登记绑定请求
和 FW 仓级只读 provenance 凭证，完成控制仓审批后的只读端到端验收。
正式包未发布，vxtpl 依赖与生产入口未切换。RP03、RP04 仍开放。


## 2026-12-17 · RP03 合入打包修复并启动新主干验收

Owner 确认后，[FW PR #26](https://github.com/VXTURESTUDIO/vxture-framework/pull/26)
按审核 head `cbed6130816dd0859cab25d5322bdd652c9c7868` squash 合入。
GitHub 合入人记录为 stonesmoker。新主干
`78cd42c15724532a9bf5b659e990fd8e7e74e8d9` 的 Git 树
`be33160a84b15e0c7d534e2034169671c492cea0` 与审查 head 一致。
[主干 CI](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49993571241)
和 [App RC 验收](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49993640915)
第 1 次执行已开始。vxtpl 固定到
`43aaa3471b2d87743e84b8304c0d765ce172db7b`。
两轮成功后将发起同一主干的私有双包准备。

控制仓主干仍受保护。读回 `package-release` 本机核对的规则为维护者
stonesmoker 人工审批、允许自审批、禁止管理员绕过，仅从受保护分支运行。
当前环境仍缺 `FW_RELEASE_PROVENANCE_TOKEN` 与绑定正式准备产物的
`FW_APP_RC_REQUEST`。组织 npm 列表仅有私有合成演练包。


App RC 验收成功。验收归档 ID `17088686425`，下载后 SHA-256
`495dff1ffb70cc758532daede8b40b0744f8759ec7e96e993d98e7ebf40e373a` 与 GitHub 一致。
五类验收、13 份证据文件及 14 项 vxtpl 候选适配通过。控制仓当前
`f23428b` 校验器接受完整证据，已包括候选宿主日志。
归一化验收摘要 `39307eec9c9dcb9aa22fee78bdf5c43c7142e14d1da5e77608e2c3a7e0dca36b`。

主干 CI 第 1 次执行通过 quality-gate 和 AF03。已触发
[同提交双包准备](https://github.com/VXTURESTUDIO/vxture-framework/actions/runs/49995201185)，
准备预检通过，已从指定验收运行下载证据。

私有双包准备第 1 次执行通过，GitHub 产物 ID `17089566185`，到期时间
`2026-12-24T06:50:50Z`。归档 SHA-256
`e017f35572e5cfde03a0b92a690a68761efba58b10bd903d465f42a62a13d0b5`，独立下载同摘要。
同版控制仓校验器在本机使用已登录 GitHub 身份，通过真实 API 核对当前主干、唯一合入
PR、三轮工作流的 SHA 与 attempt、归档和包内容。核对两个 tarball 的 SHA-256，
服务端依赖同版本 App core，App core 的 DS peer 固定到 `18.0.0-rc.0`。

| 包 | 版本 | SHA-256 |
| --- | --- | --- |
| `@vxturestudio/app-framework` | `1.0.0-rc.0` | `18e1e64b5172baef884cfcc0a7d958aa2d26bca36b07c9f551d144f00e02f41e` |
| `@vxturestudio/app-framework-server` | `1.0.0-rc.0` | `46e9650999a27e81360b72b26e59e8b5dba09c55949086b91fb3921dd9d7f32d` |

已在受保护控制仓环境 `package-release` 登记 `FW_APP_RC_REQUEST`，
申请摘要 `9bd766c0255335cef7f7ff1fb6dbdd36a524c3474f0f9f5f421513c5f6244c86`。GitHub 回读确认该名称。
环境仍缺 `FW_RELEASE_PROVENANCE_TOKEN`。已有 Actions Read 凭证不足以核对
提交和 PR。待配置仅限 FW 私有仓、Actions、Contents、Pull requests 只读的凭证，
再执行控制仓 `verify-app-rc`，由 stonesmoker 在 GitHub 审批。当前通过的是
控制仓校验器的本机真实数据验证，环境审批后的执行待完成。正式发包工作流尚未启用，
App RC 未写入 registry，vxtpl 正式依赖和生产入口未切换。RP03、RP04 仍开放。

## 2026-12-17 · RP03 控制仓只读运行

维护者生成并保存仅限 FW 仓的 fine-grained PAT，权限为 Actions、Contents、
Pull requests 和默认 Metadata Read。GitHub 已回读 package-release 的
`FW_RELEASE_PROVENANCE_TOKEN` 与 `FW_APP_RC_REQUEST` 名称。核对控制仓
protected main、stonesmoker 审批和管理员不可绕过，以及 FW 当前主干与私有归档摘要。

从控制仓 main `f23428b9353f5787a30862a64860040a0c016fc9` 发起
[App RC 只读验收](https://github.com/vxture/framework-release-control/actions/runs/49999352123)。
运行输入仅为已绑定私有请求的 SHA-256。GitHub 环境审批由维护者完成，
工作流只读验证 FW 双包及来源。

GitHub 记录 stonesmoker 已批准 `package-release`。控制仓运行
`49999352123` 第 1 次执行成功，唯一任务 `verify-app-rc` 通过，
固定回执确认 FW 当前主干、五类验收及 App 双包来源与内容通过验证。
公开运行无 artifact，组织 npm 列表仍只有私有合成演练包。第一阶段主干
准备和第二阶段的控制仓只读端到端验收完成。下一步准备正式发布工作流，
审查凭证隔离和发布条件，经维护者单独批准后执行，随后推进 RP04。


## 2026-12-17 · RP03 安装正式发布工作流并启动只读预演

[控制仓 PR #7](https://github.com/vxture/framework-release-control/pull/7)
审核 head `f476a2897b196a1ef0b745deaa6bda92fc25353d` 的
[PR CI](https://github.com/vxture/framework-release-control/actions/runs/50001812806) 通过，
squash 合入受保护 main `e776e1488c0191fd77496f536a3679d88029287c`，合入树与审核 head 一致。
[主干 CI](https://github.com/vxture/framework-release-control/actions/runs/50001985435) 通过。
本地 15 项测试、YAML 解析、合成包打包和已批准归档的真实只读复验通过。

`publish-app-rc` 仅允许维护者从受保护 main 手动触发，要求环境审批和实际审批记录。
默认只读预演，显式写入时才读取独立的 `FW_APP_RC_PACKAGES_TOKEN`。
写入先检查两包名均未占用，逐包核对私有可见性、链接、完整性和 rc 标签，
失败后停止并对账。现有 App 包依然只在 FW 私有归档中。

[发布流程只读预演](https://github.com/vxture/framework-release-control/actions/runs/50002228184)
使用 `publish=false` 绑定前次验收的同一份私有归档。待维护者在 GitHub 审批。
正式写入凭证未配置，写入运行未发起。RP03、RP04 仍开放。


GitHub 记录 stonesmoker 批准发布流程的只读预演。运行 `50002228184`
第 1 次执行成功。受保护主干 `e776e14` 上的新发布任务使用 Actions
与 Contents 只读 workflow token 读取环境规则和实际审批，再用 FW 专用
只读凭证核对当前主干、验收、归档和双包。固定回执确认全部校验通过。
写入步骤在 GitHub 记录为 skipped，公开运行无 artifact，组织 npm 包仍只有
私有合成演练包。正式写入待配置 `FW_APP_RC_PACKAGES_TOKEN` 并获得
写入运行的单独审批。现有 FW 双包归档到期 `2026-12-24T06:50:50Z`。


## 2026-12-17 · RP03 正式 App RC 写入审批

维护者生成并保存 7 天 GitHub Packages classic PAT，仅包含
`write:packages` 和自动包含的 `read:packages`。GitHub 环境已回读
`FW_APP_RC_PACKAGES_TOKEN` 名称。控制仓 protected main `e776e14`、
预演 `50002228184` 的成功与审批记录、FW main `78cd42c`、归档
`17089566185` 和私有请求 SHA-256 均已复核。发起
[正式 App RC 发布](https://github.com/vxture/framework-release-control/actions/runs/50007882479)，
绑定现有 `app-framework` 与 `app-framework-server` 的 `1.0.0-rc.0`
私有双包。GitHub 环境审批由 stonesmoker 完成，实际写入与回执待验。

## 2026-12-17 · RP03 首次正式运行停止与仓库预检修复

GitHub 记录 stonesmoker 已批准 [正式发布运行 50007882479](https://github.com/vxture/framework-release-control/actions/runs/50007882479)。
第 1 次执行在 registry 阶段失败。组织 npm 列表仅有私有演练包，
App 双包的管理 API 各返回 HTTP 404，npm 也各返回 E404，未观察到部分写入。
当前私有归档 ID 和请求保持有效。

复现原预检要求 HTTP 404 的正文为 `Not Found`，而两个 GitHub Packages
端点均实际返回 `Package not found.`。 [控制仓 PR #8](https://github.com/vxture/framework-release-control/pull/8)
改以 REST 404 和 npm E404 共同确认包名未占用，先以同一 npm 凭证读取私有
演练包，发布步骤增加固定阶段回执。15 项测试通过，实际双包包名的只读
预检复验通过。首轮日志仅到 registry 阶段，现有证据未单独标明当次失败的具体断言。


PR #8 的 [PR CI](https://github.com/vxture/framework-release-control/actions/runs/50010248247)
通过，squash 合入受保护主干 `b17c458bb91e6ef5bc1f78d803a3f37d4539449c`，合入树等同审核 head。
[主干 CI](https://github.com/vxture/framework-release-control/actions/runs/50010576804)
通过。复核组织 npm 无 App 两包，重新使用现有私有双包请求发起
[正式发布新运行 50010746295](https://github.com/vxture/framework-release-control/actions/runs/50010746295)，
由 stonesmoker 对此运行独立环境审批。

## 2026-12-17 · RP03 正式私有双包发布完成

[正式发布运行 50010746295](https://github.com/vxture/framework-release-control/actions/runs/50010746295)
在控制仓主干 `b17c458`、stonesmoker 环境审批后首次执行成功。
FW 来源为 `78cd42c15724532a9bf5b659e990fd8e7e74e8d9`。正式 npm 双包均为
`1.0.0-rc.0`，关联 FW 私有源仓，各只有一个版本，`rc` 指向该版本，
匿名 tarball 请求均为 HTTP 401。独立读取 registry 元数据并下载
包档，SHA-512 integrity 和下载 SHA-256 均与已审归档一致。

| 包 | registry integrity |
| --- | --- |
| `@vxturestudio/app-framework` | `sha512-egA+CUnnSWmUiAyKGCJRNyryvX1U2Gtw3LaMD2B1SnFlbrCpJcuOmFva7Ert+eY+agUJq0ptY/wk7pmanAN26g==` |
| `@vxturestudio/app-framework-server` | `sha512-EOHwrrqASN5Umn0rsyTnjIQi7NnX9zM2b6aTvHFcyNR9uJTyH+DMURVkVfuuMvZpEDYr9OWchnREMs2EyqQY+w==` |

RP03 完成。RP04 进入 vxtpl 正式包安装验收。产品正式依赖及生产挂载另行核验。


## 2026-12-17 · RP04 正式包的隔离安装验证

独立目录从 registry 安装 FW App 双包 `1.0.0-rc.0` 和 DS
`18.0.0-rc.0`，按 FW 当前版本补齐 Tailwind CSS 与 Phosphor 的 peer。
pnpm 严格 peer 检查和 frozen-lockfile 重装通过。锁文件双包 integrity
与正式发布回执一致，无 file/link/workspace 依赖。隔离锁文件 SHA-256
`ac02aed16789c74af34d380a627f8f19591342f1298087a7fb1dc0bf6216dceb`。

vxtpl 主干 `43aaa3471b2d87743e84b8304c0d765ce172db7b` 的 14 项实际适配检查通过，
包括严格类型、模拟双端登录及撤权和跨 bundle 的服务端宿主。无 FW 源码
alias。此轮在隔离目录验证，产品仓正式依赖锁定、启动挂载、真实平台注册
与验证仍待完成。

## 2026-12-17 · RP04 vxtpl 开发分支采用已发布 RC

[vxtpl 草稿 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123) 的
`codex/vxtpl-rp04-published-app` 提交 `c8ab5e87278a44e9ce93913c774553f0956abb58`
从 GitHub Packages 精确锁定 DS `18.0.0-rc.0`、FW App 与 Server `1.0.0-rc.0`。
产品锁文件 SHA-256 为
`6b33fe594c152c84778f6d38f57a60e85d056c23652b7e6962218316b9d70f7c`。

Next Node instrumentation 已装配产品宿主，沿用客户和运营的独立注册、产品 Redis、
客户 OBO 以及运营 PostgreSQL grants/audit。C2 会话无效化覆盖旧缓存与 FW 缓存。
适配 DS 18 的按钮、弹层、标题、选择框与主题，继承原主题存储和首屏主题。
资源指标清单与 workforce history 留待对应业务批次接入。

冻结安装、19 项包组合校验、244 项应用测试、24 项运行与组包测试、4 项配置预检和
14 项候选适配检查通过。[开发分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50023318978)
五个任务通过，包含标准 Linux Next.js standalone 构建。
[面向 main 的 PR CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50023396844)
在 `test-coverage` 的 stable 版本校验拦下三个 RC，安装、锁文件校验和构建通过。
GitHub 显示该草稿 PR 合并受阻。

Windows 标准构建遇到 standalone 符号链接复制 `EPERM`。本机临时关闭 standalone 构建后，
最终提交的 Next 进程成功启动，隔离 Redis 夹具记录一次启动校验。客户和运营匿名会话入口均返回
HTTP 200，匿名运营访问返回 401，门禁 200，`/home` 与 `/entitlement-matrix` 均返回 307。
临时配置已恢复，开发工作树干净。启动证据位于
`D:/MyWebSite/vxture/_codex-fw-rp03-cache/vxtpl-rp04-startup-smoke.json`。

RP04 开发接入验收完成，生产主干正式采用仍开放。VT02 的第 4 项已完成开发分支的包锁定和启动挂载，
待使用稳定版通过主干检查。第 5 项仍待真实双端注册、登录、撤权与运营授权审计验证。
生产 DDL、主干合入与部署均未执行。

## 2026-12-17 · VT02 运营登录落地与真实平台勘验

Framework 的运营登录回跳和退出默认落到 `/operations`。产品已实现运营认证和准入 API，
原先缺少 `/operations` 页面，该路径也会被客户门禁拦截。在 [草稿 PR #123](https://github.com/vxture/vx-agent-vxtpl/pull/123)
提交 `624ff59b1c7c5f9fd97851126a58834c7faa7c62` 补齐运营入口。页面复用 Framework 运营门禁与
DS 卡片，由服务端读取运营准入。客户 Cookie 无法打开运营区，只有精确的运营根路径交给独立门禁。
工作人员准入和每项业务动作的本地授权继续各自校验。

应用全套测试及类型检查通过。[开发分支 CI](https://github.com/vxture/vx-agent-vxtpl/actions/runs/50027520935)
五个任务成功，包含 Linux standalone 构建。Windows 临时关闭 standalone 后用隔离 Redis 夹具启动，
确认匿名及仅带客户 Cookie 的 `/operations` 都显示运营登录，匿名准入 API 返回 401，客户 `/home`
仍跳回客户门禁。路由回归覆盖运营已授权、未分配、跨面和异常准入回执。证据保存于
`D:/MyWebSite/vxture/_codex-fw-rp03-cache/vxtpl-vt02-workforce-entry-smoke.json`，本机构建配置已恢复。

线上只读检查：Accounts discovery 和 JWKS 都返回 200。`vxtpl.ruyin.work/api/health` 返回生产
`v0.4.12`，客户登录以 `client_id=vxtpl`、PKCE S256 发往 Accounts，Accounts 返回客户登录入口。
该部署的运营 session 路径被重定向到客户门禁，运营准入 API 返回 404。
仓库只配置 `production` Environment，预留 `beta-vxtpl.vxture.com` 未解析出地址。
Opera 入口要求工作人员账号登录，平台实际的 vxtpl 客户端清单尚待核对。本机严格预检通过三包检查，
当前进程未装载真实客户、运营注册与 Redis 配置。

真实验收所需输入为可运行该提交的验收地址、分别匹配该地址的客户和运营注册、验收账号及其目标授权。
运营侧使用受限测试授权，验证未分配、获权、撤回后拒绝及数据库审计。客户侧验证登录回跳、C2
范围、退出回调；双端分别保留回执，并确认客户和运营会话无法交叉使用。
VT02 第 4 项开发接线通过，第 5 项真实平台验收仍开放。此轮未变更真实平台登记、授权、数据库或部署。

## 2026-12-17 · VT02 Opera 真实客户端登记回读

维护者登录后，在 [vxtpl · 登录与回调](https://opera.vxture.com/product/integration/vxtpl#section-login)
核对产品下的四组登记。当前正式租户端的 `vxtpl` 客户端已启用，使用机密客户端和 PKCE。
登录回调为 `https://vxtpl.ruyin.work/auth/callback`，登出回跳为 `https://vxtpl.ruyin.work/`。
Opera 显示该组合最近观测到登录 `2026/12/16 11:10:29`。这条证据属于现役正式租户组合，
候选提交 `624ff59b1c7c5f9fd97851126a58834c7faa7c62` 的登录验收另行执行。

| Opera 登记组合 | 回读结果 |
| --- | --- |
| 正式环境 · 租户应用端 | `vxtpl` 已启用，回调已登记，已有登录观测 |
| 正式环境 · 运营管理端 | 未接入 |
| 预发布环境 · 租户应用端 | 未接入 |
| 预发布环境 · 运营管理端 | 未接入 |

现有 ADR-002 将 vxtpl 设为仅运行正式环境。仓库已具备 ADR-007 的 `beta-*` 构建和部署入口，
GitHub 当前仅有 `production` Environment，预留验收域名 `beta-vxtpl.vxture.com` 未解析出地址。
拟复用该预发布方案时，先落实精确域名、隔离栈、Redis、PostgreSQL 与独立部署配置，再由 Opera
登记租户 `vxtpl-beta` 与运营 `vxtpl-operations-beta`。对应路径如下，实际登记使用获选验收环境的同源地址。

| 用途 | 租户应用端 | 运营管理端 |
| --- | --- | --- |
| 登录回调 | `/auth/callback` | `/operations/auth/callback` |
| 登出回跳 | `/` | `/operations` |
| 后通道退出 | `/auth/backchannel-logout` | `/operations/auth/backchannel-logout` |

取得独立测试账号与最小授权后，验证双端各自的登录、准入、撤权及审计，核对会话跨端拒绝。生产
正式包采用仍走 stable 校验。此轮完成真实注册盘点，未创建凭据、修改登记、开通环境或触发部署。
