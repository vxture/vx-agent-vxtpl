import type { ExamplePresentation } from "../framework/example-presentation";
import { productRoutes } from "../framework/product-experience";
import { LEADERBOARD_SIZE, QUALIFY_MS } from "./rules";

export const examplePresentation: ExamplePresentation = {
  settings: {
    id: "challenge",
    label: "\u6311\u6218\u89c4\u5219",
    description: "\u67e5\u770b Emberstorm \u7684\u8fbe\u6807\u6761\u4ef6\u548c\u6392\u884c\u699c\u89c4\u5219",
    icon: "flag",
    rows: [
      ["\u8fbe\u6807\u65f6\u957f", `${QUALIFY_MS / 1000} \u79d2`],
      ["\u6392\u884c\u699c\u540d\u989d", `\u524d ${LEADERBOARD_SIZE} \u540d`],
    ],
  },
  homeMetrics: records => ({
    title: "\u6311\u6218\u6982\u51b5",
    description: "\u6700\u8fd1\u516d\u6b21\u6311\u6218",
    items: [
      { id: "finished", label: "\u5b8c\u6210\u6311\u6218", value: records.length, unit: "\u6b21", href: productRoutes.work, icon: "flag" },
      { id: "qualified", label: "\u8fbe\u6210\u76ee\u6807", value: records.filter(item => item.status.tone === "success").length, unit: "\u6b21", icon: "target" },
      { id: "progress", label: "\u6700\u9ad8\u8fdb\u5ea6", value: records.length ? Math.max(...records.map(item => item.progress?.percent ?? 0)) : null, unit: "%", icon: "chart-line" },
    ],
  }),
};
