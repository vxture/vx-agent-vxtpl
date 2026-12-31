import type { ConsultationAnswer } from "./contracts";

export const sampleConversations = [
  { id: "delivery", project: "supplier", title: "交付与验收", question: "采购合同应如何约定设备验收？", focus: "验收期限、标准与书面记录" },
  { id: "risk", project: "supplier", title: "赔偿责任与上限", question: "如何梳理供应商赔偿责任的边界？", focus: "损失范围、金额上限与例外" },
  { id: "policy", project: "policy", title: "制度发布准备", question: "内控制度发布前应核对哪些材料？", focus: "生效日期、审批记录与执行范围" },
] as const;

export function sampleAnswer(focus: string): ConsultationAnswer {
  return {
    paragraphs: [{ text: `先形成一份核对表，明确${focus}。将现有材料中的约定与拟确认事项逐项对照，记录双方尚未确认的内容。`, citations: ["K1", "W1"] }],
    gaps: [`核对${focus}`, "补齐适用文件的版本和生效日期"],
    sources: [
      { id: "K1", kind: "knowledge", title: "内部审阅清单（样例）", location: "样例版本 1", excerpt: `提交复核前，应记录${focus}，并注明材料的版本和待确认人。`, links: [] },
      { id: "W1", kind: "web", title: "公开信息核验指引（样例）", excerpt: "核对发布单位、发布日期和适用范围，再与内部材料逐项对照。", links: [] },
    ],
    retrieval: { knowledge: "found", web: "found" },
  };
}
