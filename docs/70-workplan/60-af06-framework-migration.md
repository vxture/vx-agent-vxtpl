# AF06 框架接入候选

本文保留阶段记录。现行入口与退役状态见 [Vxtpl 代码与架构收敛](71-vxtpl-code-convergence.md)。

状态：部分实施，尚未切换产品运行链路。源工作树200279a4有203项未提交改动；本工作区从最新origin/main449e171独立建立，原工作树不搬移、不清理。两者DS/页面差异需逐项迁移评审，不把旧工作树整树覆盖main。

候选scripts/framework-candidate提供产品自有PostgreSQL CAS、客户/工作人员独立runtime和请求级AI授权绑定。代码未挂载，不在产品package.json引用未发布版本或file路径；不是产品已消费四包。DDL待选下一产品增量编号并按db-init审核，当前不执行生产DDL。

已在框架候选验证：真实PostgreSQL并发CAS/重开/键隔离/服务角色无DDL和delete；产品端口注入的客户/工作人员绑定、权限撤销与workspace切换。此证据不是平台真实SSO或产品浏览器验收。

实际发布阻断：框架main保护API403、package-release protection_rules为空、PR18未人审/合并，四包private0.0.0；AF03 DS发布按用户要求暂缓。不得自审/绕过保护/本机包代正式发布。运营staff注册和可信产品授权需独立配置，不能以客户owner替代。

剩余：M01设计dirty与main差异账本；M02 Node24及精确依赖；M03–M06真实产品配置/双平面/门禁Shell；M07调度/模型工具/审计/历史草稿；M08 AI前端；M09 HTML/Figma/重复CSS清理；M10全部产品设计与功能验收。未配置能力明确不可用，展示fallback不授权。
