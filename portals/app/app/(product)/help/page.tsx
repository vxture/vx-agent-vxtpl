"use client";

import { useRouter } from "next/navigation";
import { ProductHelpPage, type ProductHelpTopic } from "@vxturestudio/app-framework/pages/react";
import { productExperience, productRoutes } from "../../framework/product-experience";

const topics: ProductHelpTopic[] = [
  {
    id: "history",
    title: "查看工作记录",
    category: "工作空间",
    paragraphs: ["工作首页显示最近的记录。打开全部工作可以查找当前工作空间的历史记录，再打开一条记录查看结果。"],
    actions: [{ label: "全部工作", href: productRoutes.work }],
  },
  {
    id: "platform",
    title: "查看产品接入",
    category: "平台接入",
    paragraphs: ["打开平台接入演示可检查当前工作空间的登录、准入、订阅权益和服务授权。实际调用需要验收账号与对应授权。"],
    actions: [{ label: "平台接入演示", href: productRoutes.platformCheck }],
  },
];

if (productExperience.example?.href === productRoutes.play) {
  topics.unshift({
    id: "challenge",
    title: `开始 ${productExperience.example.label} 挑战`,
    category: "挑战",
    paragraphs: ["用方向键躲避弹幕，撑过 20 秒即达标。结算后可以再玩一局，或点击 HOME 返回工作首页查看成绩。"],
    actions: [{ label: "开始挑战", href: productRoutes.play }],
  });
}

export default function HelpPage() {
  const router = useRouter();
  return <ProductHelpPage topics={topics} onNavigate={href => router.push(href)} />;
}
