# RP02 · DS 三包 RC 发布与安装验收

<!-- current-release-state -->

主干 8356924274e58705d10f5e12e7d45433093d8422 的 CI 49792595513 状态为 success。发布演练 49793580883 状态为 success。发布运行 49794236277 状态为 success。

<!-- /current-release-state -->

2026-12-16，继续推进已批准的RP01–RP04发布计划。当前详细状态和精确CI结果见
[机器证据](67-rp-source-pr-and-ci.json)。本记录接续66，不能将此前候选安装结果
当作最新源码的正式发布验收。

## 本阶段实施

- 原源码PR #165已正常合并为dd0df489，主干CI49784307141成功。
  首次正式dry-run49785405147在读取main保护时HTTP403失败，未执行发布。
- 修复[PR #167](https://github.com/vxture/vxture-design/pull/167)将审计读取单独
  绑定DS_RELEASE_AUDIT_TOKEN；发布写包仍使用环境审批后的短期GITHUB_TOKEN。
  PR精确head c9ed870的CI49786044710全部成功，正常squash合并为
  9d454f45ba7bc5554970e107eca3c175aabf980f；最新主干CI49789215985的
  quality-gate与preview-build均成功。
- owner授权配置只读审计凭证，已完成GitHub身份核验；表单仅选
  vxture/vxture-design，Administration/Actions/Contents/Pull requests只读，
  Metadata默认只读，组织权限0，有效期至2027-01-15。维护者已生成人工凭证，
  仓库Actions Secret DS_RELEASE_AUDIT_TOKEN已保存并通过页面确认。
- [PR #168](https://github.com/vxture/vxture-design/pull/168)补齐GitHub提交检查读取：
  演练和发布任务都给短期工作流令牌声明`checks: read`，个人审计凭证范围维持上述
  设置。发布测试13项、格式和暂存密钥扫描通过。PR CI49791490519的质量检查、
  浏览器验收与Sonar通过，正常合并为8356924274e58705d10f5e12e7d45433093d8422。
- 最新主干CI49792595513的quality-gate与preview-build均成功。
  [三包RC发布演练](https://github.com/vxture/vxture-design/actions/runs/49793580883)
  已通过分支保护、发布环境和主干CI预检，完整构建、测试和打包成功。
- 下载GitHub Actions产物16996952049，逐项核对三个tarball的SHA-256、内部
  manifest、导出、依赖和源码版本，证据已记入JSON。维护者stonesmoker批准
  package-release后，[正式发布运行49794236277](https://github.com/vxture/vxture-design/actions/runs/49794236277)
  使用同一主干与同一产物成功发布。

- 从DS PR #165的6e234b0建立独立发布工作区，保留原开发工作树；按文件摘要复制
  累计已批准修改，排除所有层级output、本地依赖及凭证。
- 更新既有[DS PR #165](https://github.com/vxture/vxture-design/pull/165)，未另建
  重复候选PR。三包候选为tokens6.1.0-rc.0、ui15.0.0-rc.0、system18.0.0-rc.0。
- 用户面板删除scope字段与租户切换结构，恢复个人meta；独立紧凑租户入口保留。
  FW消费侧同步删除向用户信息区注入scope的代码。
- 修复测试fixture缺少resources、this类型和品牌URL校验lint问题；生成器统一
  格式化品牌素材源码，防止构建后format检查重新失败。
- 依赖审计发现GHSA-rfgr-cjwv-66j6；在各自主版本内修复semver6.3.2/7.8.6，
  冻结安装与审计复验通过，没有豁免告警。
- 发布前CI实测修复：RC版本变异样例；滚动指示的新隐藏/双箭头/不可交互契约；
  指标摘要趋势底部对齐；Card标题长词换行和精简示例标题；标题容器宽度判定；
  账户徽章恢复已批准的两端分布；工具栏与辅助说明按现行DS token验收。
- 组件登记不再写死98项，改为从源码登记表逐项核对浏览器实际测量的105个
  组件区块；不因新增组件漏测或只更新一个计数。
- 暗色统计链接使用可读文字语义色，修复实际3.46:1对比度不足。

## 已取得的验证

独立工作区冻结安装、三包构建、全仓类型与lint、格式、完整设计守卫、严格
server入口、42份文档版本、13项发布策略测试、13项守卫变异自测和密钥扫描通过。
组件全量UI745/System360通过；后续结构改动71项、统计链接4项定向验证通过。
这些结果对应各自测试时点，最终精确提交以远端CI为准。

本地受控外壳27组、组合54组、面板27组、角色27组、信息控件27组与6路由
登记/default核对通过。最新无障碍检查和远端CI状态单独记录，不从历史绿灯推断。
保留所有失败日志和CI运行，未删失败检查或降低门槛。

五包本地组合演练重新实际安装、执行vxtpl12组适配器检查通过，记录于
FW output/rp03b/cohort-f6RVgb。该演练在后续纯展示修正前执行，不能替代最终
registry依赖安装或最新正式发布验收。产品manifest/lockfile尚未升级。

## Registry 验收

| 包 | 已发布的 `rc` | `latest` |
| --- | --- | --- |
| `@vxture/design-tokens` | `6.1.0-rc.0` | `6.0.0` |
| `@vxture/design-ui` | `15.0.0-rc.0` | `14.1.0` |
| `@vxture/design-system` | `18.0.0-rc.0` | `17.1.0` |

三个版本的registry SHA-512均与已批准的演练tarball逐字节摘要一致。独立消费者
使用空pnpm store从GitHub Packages下载三包，锁文件记录的来源与完整性也逐项匹配。
`MetricSummary`、`ShellScopeButton`及`@vxture/design-system/server`入口验证通过。
同一消费者搭配两份本地FW App候选tarball，vxtpl严格类型检查和12项适配验证通过。
FW两包的registry安装、产品依赖升级与真实平台验证仍归RP03/RP04。

## 全部批次

| 发布批次 | 状态 |
| --- | --- |
| RP01 规则与验收分层 | 本地完成，单人维护规则已实施 |
| RP02 DS发布 | 完成。已按保护规则发布三个RC，registry完整性、隔离安装和导出通过 |
| RP03 FW App发布 | 已具备配套DS RC。FW私有main保护实测仍403，发布环境审查规则为空，App两包待完成受保护发布 |
| RP04 vxtpl采用 | 三个正式DS RC加两个本地FW候选通过12项验证。等待正式FW包，再锁定完整组合并完成产品上线前验收 |

发布与采用剩RP03、RP04两批。

| 产品批次 | 状态 |
| --- | --- |
| VT01 基线与工具链 | 本地完成 |
| VT02 注册、身份与权限 | 3/5，正式采用/真实平台两项开放 |
| VT03 门禁、外壳、首页、偏好 | 待实施 |
| VT04 运营、平台接入、验证 | 待实施 |
| VT05 AI、画布、任务、存储 | 待实施 |
| VT06 清理、模板、完整验收 | 待实施 |

产品5批未关闭，其中后4批待实施。

| 体系批次 | 状态 |
| --- | --- |
| S0 | 架构提案已交付 |
| S1 | 本地完成 |
| S2 | 本地完成；本轮补齐用户/租户信息边界 |
| S3 | 本地完成 |
| S4 | 本地完成 |
| S5 | 本地完成 |
| S6 | 平台/正式采用/视觉/CI与人工发布审批4项仍开放 |
| EG01 | 本地完成 |
| AF03 / AF06 / PF08 / PF09 | 开放，与S6、RP和VT重叠，不相加 |

本轮发布范围是DS三包RC。产品依赖和生产环境仍等待RP04，FW私有仓发布保护仍等待组织配置。
