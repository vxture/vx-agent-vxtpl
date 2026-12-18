# 本地展示样本

2026-11-30，按owner要求补齐本地空数据下的完整展示。复用当前工作卡片、详情页、DS按钮与状态标，不新增卡片皮肤。

本地开发在真实工作数据缺失时显示16条样本：设计文档、调研报告、文档处理、运营分析、AI对话与挑战记录，覆盖完成/进行中、负责人、时间与四阶段进度。首页展示6条，全部工作分页12+4条，每条有可打开的详情。样本ID单独使用sample-work前缀，数据不写入数据库。

首页与工作列表的本地展示条提供完整样本、空内容、受限、不可用和真实数据五个入口：`?sample=full/empty/locked/unavailable/live`。无参数时优先保留已有真实记录；无数据才显示样本。分页保留显式sample参数。

关注区注入带“展示样本”说明的监测数据；样本刷新只更新本地时间，不调用平台API。查看真实数据保留原有接口、门禁和错误语义。监测样本不等于服务已联调成功。

启用条件全部在服务端：NODE_ENV=development，DEPLOY_STAGE缺失或dev，且VXTPL_DESIGN_CHECK不为1。beta、production、测试进程及标准浏览器验收不启用。URL参数不能打开正式环境的样本，不影响auth/session、平台预检、调用接口或API权限。

实现入口：framework/local-display-samples.ts、recent-work.server.ts、local-sample-notice.tsx；页面只消费展示适配层，真实game查询未修改。

验证：三项样本边界/分页/状态测试、五项既有复用测试通过；桌面1579与窄屏360验证首页6条、列表12+4分页、详情、三种空/受限/失败状态、无水平溢出和样本监测不请求API。报告为output/local-samples-report.json。完整设计门槛与证据以output/design/report.json为准。
