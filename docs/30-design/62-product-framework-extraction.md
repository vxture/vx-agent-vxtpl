# 产品通用框架抽取设计

日期：2026-11-30。状态：规划完成，未开始包实现/发布。权威：[product_260产品通用框架与独立授权边界](D:/MyWebSite/vxture/vxture-platform/docs/30-design/product_260_product-framework.md)；沿用product_200/210/240/250/251及平台060/061，不变更平台授权契约。

## 1. 定位

vxtpl已经打通通用框架、平台接入与示例产品。本轮从现有实现提取可共享机制，让vxtpl消费同一包并继续作为真实产品验收；不是另外写一套框架，也不迁移其他产品。

三层：design提供视觉原语和标准交互；框架组合平台通用外壳、页面与接入机制；产品持有独立注册授权、配置、路由、能力矩阵、业务数据和业务动作。共享包版本不等于共享身份、凭证、缓存或部署。

## 2. 目标包（暂名）

| 包/入口 | 内容 | 禁止依赖 |
| --- | --- | --- |
| @vxture/product-framework/contracts | 展示DTO、错误码、配置、资源/门禁模型与纯映射 | Node密钥/Redis/Next/React运行时 |
| @vxture/product-framework/react | AccessPage/Card/RecoveryDialog、ProductHeader、TenantPanel、AccountPanel、Footer、Provider | 产品BRAND、app路由、Prisma、服务端凭证 |
| @vxture/product-framework/client | 当前产品同源API端口、事件订阅、请求协调、scope generation | 跨产品认证代理、长期Token、平台服务秘密地址 |
| @vxture/product-framework-server | 每产品实例的RP/S2S/平台客户端、协议校验、存储端口 | React/DS/浏览器导出，硬编码vxtpl或共享全局凭证 |
| vxtpl宿主适配 | Next route/cookies/redirect、Redis/Prisma/部署接线、产品能力声明及示例业务 | 复制已抽取公共组件/CSS并再次维护 |

两包工作空间的位置、公共名字、发布权限和兼容矩阵在PF00锁定；当前不创建新仓或发布包。framework与design独立版本，记录兼容范围，不要求同版本号。

## 3. 当前源码归属与抽取顺序

| 现有源码（相对portals/app/app） | 通用部分 | 必须留在产品/宿主 | 批次 |
| --- | --- | --- | --- |
| access/entry-card、entry-copy、recovery-dialog、gate.css | 门禁结构、18状态预设、受控身份/动作、400px配方 | 产品名称、已核验数据、合法动作和恢复目的地 | PF01 |
| access/entry-shell、product-gate、entry-policy | 页面框架、展示映射、checking/retry/limited协调 | /api/access路由、gateLoginHref、鉴权结果与订阅URL授权 | PF01/02/04分层拆解，不整文件搬迁 |
| session-control、auth/session-events-client、framework/product-session* | 同源资料获取、单订阅、多消费者、事件generation、未知/fallback呈现 | 本产品同源端点、撤销策略和服务端AccessDecision | PF02 |
| framework/product-chrome、product-brand、product-header-search、product-launcher*、product-preferences | G1-G9、标准面板/导航组合、偏好、Footer和响应式 | 品牌、业务菜单、目录、路由、特有动作 | PF03 |
| auth/lib/config、oidc、pkce、session-store、session、client-auth、lib/s2s-token | 通用协议机制和存储端口 | 环境值/密钥、Next cookie路由、Redis连接配置、部署策略 | PF04；先建立实例隔离再抽缓存 |
| entitlement/product-authority、workspace-authority、resolver、platform-client、platform-resolver | 平台scope校验、产品准入解析、C2缓存/失效和错误映射 | 产品code注入、CAPABILITY_MATRIX、功能/资源键、业务操作前校验 | PF04/05 |
| provisioning、usage/lib、webhook、reconcile | 签名/幂等/序列/收据机制和存储端口，按完整链路评估 | 本产品secret、DB连接/DDL、业务计量事件生成、内部job授权 | PF05，不能只迁移HTTP工具丢事务边界 |
| chat/atlas-client、runos/client | 若无已有SDK可复用，再按需独立协议适配 | prompt、聊天/技能编排、产品授权能力、业务写操作 | PF05候选，非首批必迁 |
| game、play、recent-work、agent任务编排、业务表 | 不抽入通用框架 | Emberstorm、工作记录/详情、业务配额计数、业务审计内容 | 产品保留 |

ds.tsx客户端边界的旧缺陷注释需先按DS17复现；不直接复制进新包。共享状态Provider不得引入第二套主题/偏好机制，优先复用DS现有能力。

## 4. 独立授权与隔离验收

- ProductIdentity含productCode、issuer、clientId、stage、appOrigin，字段各司其职；BRAND.displayName不参与授权。beta client不改变productCode。
- server runtime的产品配置由服务端固定，每次subject/org/workspace由真实本产品会话构造。浏览器DTO和scopeKey不是授权凭据。
- 原平台票据的aud、act、scope、mode、sub、org/workspace及响应product/subject校验必须保留。用户操作OBO失败不转service/其他产品客户端。
- 现有S2S进程级Map以audience+token指纹或workspace区分，依赖单产品进程假设；抽取前改每runtime实例和完整授权上下文隔离，覆盖credential轮换与请求去重。
- C2已有stage/client/product/workspace缓存键、45秒TTL及失效围栏；保留语义。空间订阅可共享，用户席位决定不能借空间缓存共享。
- RP按clientId的Redis命名与host-only cookie保留；共享部署场景补issuer/stage/实例空间并提供迁移策略。不能将所有产品RP cookie合并。
- 前端状态切换立即隔离旧scope并拒绝晚到响应；同scope恢复草稿不自动重发。资料按需/按授权分页读取，未知不当0。
- 平台产品准入、订阅、席位、产品本地能力与员工管理权限分别判定；界面隐藏不替代API授权。
- mock/display fallback不得进入server授权结果。凭证只在server包，浏览器bundle导入必须失败。

接口审计账本须逐条记录：已有调用端点/方法、来源规范、调用主体与aud/scope/mode、数据范围、缓存与失效、错误语义、幂等/重试、产品覆盖范围、现有测试及真实验证状态。不得为了统一模型新增不存在的平台接口。

## 5. 通用门禁第一条链路

交付一个通用页面框架与18种标准预设；产品可只使用若干。固定公共Header、卡片外信息、状态卡、Footer及恢复呈现；产品传brand、localized copy、verified identity、resolved access state、受控destinations/actions。默认目的地由平台配置提供；覆盖链接仍需可信来源和安全returnTo校验。

DS负责基础控件，框架负责18预设/页面组合；无必要新增DS Token。框架采用DS Button的48px档位、身份/弹层能力，不继续复制原生按钮视觉。主次操作显式role，不能依赖数组第一个永远primary；加载/disabled/重试与恢复不可关闭约束进入模型。

先用受控数据接入页面，再迁移同源状态协调；移除框架对BRAND、process.env、useProductPreferences及产品类型的直接依赖。真实鉴权和后端契约保持，展示开发fixture与真实链路分开验收。

## 6. 发布和治理

各批PR、CI、pack安装与vxtpl验收，精确安装框架版本；DS保持独立，不将产品框架发布伪装成DS17补丁。兼容入口设明确迁移路径，不覆盖已发布包。Figma区分DS构件与框架页面组合，版本/映射与代码一起登记。

框架审计不得以“接口返回200”“引入组件”替代完整验收。现有vxtpl design静态/负向/浏览器/证据检查保持；增加两虚拟产品隔离、Next SSR/RSC/browser消费者、包导出和敏感依赖负向测试。真实平台使用vxtpl独立授权测试环境；fixture通过只能声明协议/隔离机制通过。

当前不修改运行代码、不搬目录、不创建共享凭证，不将vxtpl大量WIP一次性提交。product-definition旧“无SDK抽象”和product_240复制机制在PF00修订范围明确后更新，保留历史ADR的决策记录。
