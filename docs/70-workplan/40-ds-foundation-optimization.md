# DS基础组件优化协同计划

日期：2026-11-30。状态：owner已批准F00-F06；设计仓实现、Figma同步、DS17发布与vxtpl精确迁移及设计验收完成。

权威方向：平台仓 `D:/MyWebSite/vxture/vxture-platform/docs/10-standards/060-design-system.md` 的“基础组件下一版优化原则”。

完整批次与确认记录：[设计仓080计划](D:/MyWebSite/vxture/vxture-design-controls/docs/080-foundation-controls-optimization.md)。本文件仅登记vxtpl消费者协同，不复制第二套组件规格。

已确认：shadcn/Radix/Vega路线；基础sm/default/lg，按需xs/xl；省略size取default；每个组件独立定义常规规格；偏好按实际支持档位移动，仅到真实边界保底。文字、空间密度与控件高度分别解析。

| 批次 | 内容 | vxtpl协同 | 状态 |
| --- | --- | --- | --- |
| DS-F00 | 尺寸/偏好契约与迁移方案 | 提供55号库存和消费契约，不更改当前UI | 已完成并发布 |
| DS-F01 | Button/Input/Select等单行控件 | 预发布同排、Header及操作行验证 | 已完成并发布 |
| DS-F02 | Textarea/Field/辅助文字 | 对话输入与表单验证 | 已完成并发布 |
| DS-F03 | Badge/StatusBadge/Icon | 31处状态徽标、图标语义及Header角标验证 | 已完成并发布 |
| DS-F04 | Checkbox/Radio/Switch | 管理表选择与设置预览验证 | 已完成并发布 |
| DS-F05 | 组合输入与切换控件 | 聊天设置、偏好面板与组合对齐验证 | 已完成 |
| DS-F06 | 发布、Figma、示范迁移 | 精确安装、移除过时适配、执行设计门禁及应用回归 | 已完成 |

每批先提交具体规格及实施范围，经owner确认再改代码。当前精确消费DS17，55号库存已更新；不得先将全部md字符串替换为default，也不把布局gap、文字角色、Header高度混入公开控件size迁移。


本轮证据：UI691、Shell449及偏好解析3项测试通过；生产预览18+36组浏览器组合、13项严格守卫变异通过；类型/lint/格式、三包及预览构建通过。新鲜度核对命令与迁移规格见设计仓080计划。

独立预览：http://localhost:3060/controls 。Figma已同步，tokens6/ui14/system17已正式发布，vxtpl精确使用17.0.0。55号文档只保留剩余差异；发布和验收详情见57号迁移记录。

F06消费者验收：类型检查通过，291项应用测试通过；43项结构/检查器样本、10项DS复用回归及13个浏览器场景通过，包含桌面/窄屏、三密度×三字号和运行时负向样本。Linux Docker生产镜像构建通过；Windows原生standalone仍受本机符号链接权限EPERM限制，详情见57号记录。
