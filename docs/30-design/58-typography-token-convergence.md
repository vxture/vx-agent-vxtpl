# 全字体DS token收敛

依据：owner于2026-11-30要求所有字体使用DS token，并明确Canvas须按场景判断例外；权威已写入平台060。消费版本为DS17，未新增或修改DS token。

## 范围与选择

覆盖14份应用CSS，包括首页、业务与管理页、Agent、门禁、画布页面和游戏界面。将11份CSS中的180条旧声明替换为DS token，移除本地sans/mono字体栈。最终字体声明包含字号、字体族、字重、行高、字距及font简写；继承DS样式的inherit合法。字体样式、数字等宽等非数值行为保留CSS语义。

| 用途 | 采用来源 |
| --- | --- |
| 首页Hero标题 | DS display-sm；窄屏display-xs，默认48/30px；完整采用角色行高、字重与字距 |
| Hero说明 | DS body-large，字号偏好14/16/16；删除clamp/vw及本地1.65行高 |
| 品牌提示 | owner指定20px，DS原子text-xl；星芒20px |
| 常规正文/辅助 | body、body-large、body-small；标签label、label-small；不再保留13px等自定义中间值 |
| 页面与板块标题 | heading-1/2/3；首屏强调允许display族 |
| 门禁标题 | 沿既有门禁布局使用display-xs，其他文字采用DS角色；没有另建门禁组件 |
| 代码/单色数字字体族 | code-font-family；删除本地系统字体栈 |
| 游戏界面文字 | DS标签/正文角色及已有原子刻度；字重与字距使用DS刻度 |

## Canvas例外边界

场景内部文字按场景坐标、相机/画布缩放和DPR绘制，不强制跟随普通正文字号偏好。游戏HUD使用DS原子24px计时、10px短标记与DS代码字体族；每次开局初始化时缓存计算字体，绘制循环不读DOM。这里只适配字体，不改变游戏引擎、计时或输入。

画布页面的工具栏、属性面板和说明属于普通UI，继续严格消费DS。当前已有原子刻度能覆盖场景需求，因此没有必要为26px等历史值增加DS token。后续地图标注、图表等确有投影/缩放约束时，登记具体渲染器和原因，不把整个页面列为例外。

## 可执行机制

- DS074：全部CSS字体声明仅可引用发布DS排版token或合法继承；拒绝数字、clamp/vw、本地别名、硬编码fallback和字体栈。
- DS075：阻断JSX内联字体与任意数字排版工具类。
- DS076：Canvas可直接读取DS计算样式，或使用已登记的初始化字体缓存；破坏缓存来源必须失败。
- 新增12项负向样本，完整结构/检查器测试共55项；浏览器追加Hero三密度×三字号语义角色实测。
- 本地补充验收覆盖首页展示样本、工作列表、运营、门禁、画布与游戏，桌面/窄屏；游戏调用拦截为展示fixture，不调用真实运行服务。

最终验收结果以output/design/report.json和check:design:evidence为准。补充路由/Canvas记录位于output/typography/report.json；迁移逐条对照为output/typography-migration.json。字体已收敛不表示背景、描边、布局等其他自定义CSS也已全部DS化。


## 验收结果

最终CSS字体声明346条，其中继承13条，其他均直接采用发布DS token；零数字/clamp/vw/本地字体栈声明。类型检查、291项应用测试通过。55项结构与检查器样本、10项复用回归、13个完整设计浏览器场景及check:design:evidence通过；摘要9bac6a38075f06eb7789150a065dbfcd5f95b4f00f8c3a8ee804529a4708669a。

补充字体实测14组（六路由×两个窗口，加两个Canvas场景）：各页面无水平溢出；实际Canvas计分读取24px/DS字体，短标记10px，切换文字偏好保持原子几何。场景请求全部使用本地拦截fixture。

已知独立问题：360px游戏侧栏展开时覆盖开始按钮；本次Canvas字体测试通过键盘收起侧栏后点击开始，未使用force click，也不以字体检查通过宣称该游戏指针交互合格。该问题属于既有游戏侧栏布局，未纳入本次字体收敛。

Linux生产构建通过：使用既有Dockerfile生成vxtpl:typography-tokens镜像，冻结锁文件安装、Next编译/类型校验/静态页与standalone打包全部成功。构建日志output/typography-build.log。
