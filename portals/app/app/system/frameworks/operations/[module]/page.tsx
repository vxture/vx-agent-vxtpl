import { notFound } from "next/navigation";
import OperationsPreview from "../page";

const modules = new Set(["tenants", "services", "deliveries", "audit"]);

export default async function OperationsModule({ params }: { params: Promise<{ module: string }> }) {
  if (!modules.has((await params).module)) notFound();
  return <OperationsPreview />;
}
