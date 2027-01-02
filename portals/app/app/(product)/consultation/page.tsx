import { requireProductPage, type ProductPageQuery } from "../../access/require-product-page";
import { readWorkspaceSession } from "../../auth/lib/workspace-session";
import { productRoutes } from "../../framework/product-experience";
import { getAtlasClientConfig } from "../../chat/atlas-client";
import { knowledgeSupplyOrigin } from "../../consultation/karda.server";
import { ConsultationWorkspace } from "../../consultation/workspace";

export const dynamic = "force-dynamic";

export default async function ConsultationPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.consultation, searchParams);
  const session = await readWorkspaceSession();
  const scope = "scopeKey" in session ? session.scopeKey : null;
  const live = session.status === "ready" && Boolean(knowledgeSupplyOrigin() && getAtlasClientConfig());
  return <ConsultationWorkspace key={scope} scope={scope} live={live}
    showSetupStatus={session.status === "ready" && !live} />;
}
