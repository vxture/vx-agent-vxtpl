# Vxtpl 品牌标识

2026-11-28。根据用户提供的圆环与 V 参考，重新绘制原创 Ring V，替换前一轮 Modular V 与遗留红色 GO。未提取或复制附件矢量路径。

设计取向为挺拔、正式、克制。第三轮采用带衬线的修长尖底 V，左笔较厚，右笔较轻，顶部用弧形入笔和收笔增加字形层次。圆环缺口收窄，端面为斜向微弧切口，位置靠近上方肩部。取消圆角底与装饰模块。圆环表达完整框架，V 表达产品品牌。
用户明确以正式标识的完整形态为优先，小尺寸细节可读性不作为简化字形的理由。
2026-11-29：用户决定先采用当前第四版。交付包为 `output/brand/vxtpl-logo-20261129.zip`，包含蓝/黑/白 SVG、currentColor SVG、24/32/48/64/128/256/512/1024px 透明 PNG、预览、说明与 SHA-256 校验清单。以应用主 SVG 为导出源，保留已采用第四版，后续框架开发不继续改标识。
第四轮：V 的左上、右上与底尖均接触圆环。上方接触点采用不对称弧线过渡：左肩较厚、曲线较短，右肩更轻、回转较长；底尖延伸到圆环内缘并略重叠，避免视觉悬空。保留窄斜弧缺口。

主标识：`portals/app/public/logo.svg`，64×64 viewBox，Header 使用 24px；favicon 同源。浅底使用品牌蓝 #315BDE，深色页面通过品牌图片样式显示白色单色。无渐变、投影或背景色块。
字标使用现有产品字体与 Vxtpl 名称，名称和产品注册 code 不变。

Figma 原位更新 `Brand/Mark/Vxtpl`（14:53），保留全部品牌实例关联，未更改平台 Vxture 标识。文件：https://www.figma.com/design/2dlR42seWXdkTOrbqOJqNj?node-id=14-53 。

保留正方形比例，禁止拉伸、旋转或改变圆环与 V 的比例。标识周围至少留 1/8 边长空白。单色版本通过 currentColor 使用黑白或印刷专色。

本地设计展示与单色 SVG 位于 `output/brand/`，当前主展示为 `vxtpl-ring-three-contact.png`，主图形为 `vxtpl-ring-three-contact.svg`；各前版 SVG 保留备查，旧 GO 资产备份在 `output/vxtpl-logo-before-20261128.svg`。已检查完整形态、深浅背景与 Header 应用；未发布部署。
