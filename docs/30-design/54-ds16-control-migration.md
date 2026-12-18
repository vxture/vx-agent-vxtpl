# DS16常用控件迁移

2026-11-30，owner授权优化并发布DS，补充密度与文字偏好的联合考虑。权威：平台060，以及设计包内02视觉规格、03模式选用、04令牌契约。

## 发布来源

- 实现PR：https://github.com/vxture/vxture-design/pull/158
- 文档表格对齐：https://github.com/vxture/vxture-design/pull/159
- 发布提交：8bc2fbc7067e858cc2f1f8d434e1ea77145fc37d
- dry run：https://github.com/vxture/vxture-design/actions/runs/46299990611
- 正式发布：https://github.com/vxture/vxture-design/actions/runs/46300187358
- 包：system16.0.0 / UI13.0.0 / tokens5.0.0。三包经过PR、CI、合并及同main提交的dry run和正式发布；registry已确认system版本可读。

## 三个独立维度

| 维度 | 作用 | 约束 |
| --- | --- | --- |
| 密度 | 内容留白、行距 | 不重复缩放交互高度 |
| 字号 | Small/Default/Large语义排版 | 输入移动端至少16px，保留更大偏好 |
| 控件size | xs/sm/md/lg/xl为24/28/32/40/48px | 工具栏md、表单lg、Hero与门禁主要动作xl |

同排主次按钮同高，主次用variant表达。Header固定32px入口不受xl48px影响；Launcher保持外32/内24。只读Badge、快捷键提示、等级标记与计数使用独立注记尺寸。新字体与间距族同步类名合并规则，防止字体被误判成颜色而丢失。

行业参照：Ant Design controlHeight32、large40；Radix Themes按钮24/32/40/48。24px最小目标不应成为所有主操作的默认高度。

## vxtpl迁移与验收

首页两操作选择Button xl；移除workspace-home.css覆盖高度/内边距/字号的规则。平台诊断组标题保持原40px最小高度，旧control-2xl迁为control-lg。其余控件通过正式DS包获得新默认尺寸，面板与Header继续由现有消费契约检查。

DS发布前UI683项、system449项、12条守卫变异、三包/预览构建、类型/lint/格式、18组浏览器密度×字号×窗口组合通过。浏览器量取真实高度、字号、布局间距、输入下限、溢出，并反向注入错误高度。

vxtpl验收状态以output/design/report.json和check:design:evidence为准。新增DS069/070和对应源码变异，两个窗口各三密度×三字号实测Hero48px及14/16/18px文字；旧24px覆盖必须使验收失败。

本次发布及浏览器证据不代表Figma库、离线HTML和其他产品已完成同步；它们需要独立验收。


本地消费验收（2026-11-30）：registry精确安装16.0.0，36项结构/变异、10项DS消费回归、13组浏览器场景通过，证据摘要42195ffe20ef95cc106756f496ac7bfcfe1bc6a3ab7259b35d6ef39824ad48e8与源码匹配。288项应用测试和类型检查通过。生产构建结果以output/ds16-build.log为准。


生产构建限制：本机next build在standalone文件追踪复制阶段报Windows EPERM symlink；不能标记生产包构建通过，不修改构建配置绕过。日志output/ds16-build.log保留。DS设计仓Linux的三包与预览构建已通过，vxtpl生产打包仍需具备symlink权限的环境验收。
