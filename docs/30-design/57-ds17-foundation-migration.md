# DS17基础组件消费迁移

Owner于2026-11-30批准F05-F06，合并此前F00-F04形成tokens6.0.0 / ui14.0.0 / system17.0.0。权威为平台060/061及设计仓080计划；发布PR：[vxture-design#160](https://github.com/vxture/vxture-design/pull/160)。

## 消费变更

- 普通Button显式md改default，icon-md改icon-default；省略size仍取default。保留Hero xl、消息/回执sm，以及Header特殊入口契约。
- 两处身份StatusBadge改sm=16；普通状态省略size取default=20。没有批量改Icon显式md或布局gap。
- 清除28处失效文字角色，使用body/body-small/label/heading语义；Composer移除额外字体覆盖，由DS Textarea处理移动输入字号。
- 聊天Textarea移除旧row令牌最小高度覆盖；DS default最小80px，rows和内容可以增长，高度不跟密度切换。
- 更新设计契约revision=2026-11-30.2与DS17版本；普通操作检查改canonical default，保留全部负向样本。依据批准的文字族边界，Hero字体现为14/16/16，目标高度始终48px。

## 设计来源与边界

[Figma基础组件说明](https://www.figma.com/design/Fxrb8llzofI9MuNqQvTSEJ?node-id=3603-34)。本轮更新既有主组件与变量，保留ID和实例关系；补齐输入/选择/组合控件档位，Badge、Textarea独立尺度，偏好分段使用专用变体。Figma文件已同步不等于团队库已发布。

不将本次迁移扩大为导航、门禁、游戏、业务卡片重设计；55号文档只保留剩余尺寸差异和自建组件待审项。浏览器展示样本不是真实SSO、配额或平台联调验收。

## 发布与验收记录

DS包发布完成，消费者设计验收通过。新增DS072/073及两项负向样本，防止Button旧别名与已退役文字类回流。最终证据以output/design/report.json、check:design:evidence和下方完成记录为准，不以本说明代替实际验收。


完成记录：DS17精确安装；类型检查通过，291项应用测试全部通过。完整check:design通过43项结构/负向样本、10项DS复用回归及13个浏览器场景，桌面/窄屏与三密度×三文字档覆盖。报告：output/design/report.json。截图复核用户面板与首页Hero无裁切；check:design:evidence通过，摘要24156d3e8b3b79b257ef309a6b6156a519aab428b18497a7782e220c30842750。生产构建：Windows编译、类型与页面生成成功，但standalone符号链接因EPERM失败；随后使用仓库现有Dockerfile完成Linux生产镜像构建，镜像vxtpl:ds17-acceptance，退出码0。详见output/ds17-build.log和output/ds17-docker-build.log。

发布提交ad02fb5ea65b5f3a7d3fb8d109ba13dc45e2b7b7；[dry run](https://github.com/vxture/vxture-design/actions/runs/46361681556)与[正式发布](https://github.com/vxture/vxture-design/actions/runs/46361904865)同提交成功；registry核验三个版本可读取。

F00-F06交付记录已通过[vxture-design#161](https://github.com/vxture/vxture-design/pull/161)合并；vxtpl本地改动保留在现有工作分支，未将其他工作区WIP一并提交或部署。

Linux镜像启动冒烟：临时容器访问/home返回200并含Vxtpl标识，验证后已删除容器；保留镜像sha256:150f88d773b2609dde00e54a9fad32da7b15beacdd1696f72e428618ad277afd。
