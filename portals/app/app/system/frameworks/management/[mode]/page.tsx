import { notFound } from "next/navigation";
import { ManagementSample } from "../management-sample";

export default async function SelectionPage({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode !== "select" && mode !== "bulk") notFound();
  return <ManagementSample key={mode} mode={mode} />;
}
