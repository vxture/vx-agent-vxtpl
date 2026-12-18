import { RecentWorkCard } from "../../../framework/recent-work-card";
import { displayWorkItems } from "../../../framework/local-display-samples";
import { ProductContent } from "../../../framework/product-content";
import { ProductHeader } from "../../../framework/product-chrome";

// Explicit component fixture under the existing development-only framework gate.
// Does not enable display samples on real routes or alter authorization.
export default async function CollectionCards({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  return <div className="product-framework"><ProductHeader workspace /><ProductContent layout="business" lang="zh-CN">
    <section className="workspace-work-section" aria-label="Collection card acceptance fixture">
      <div className="workspace-work-grid" data-overview={view === "home" ? true : undefined}>
        {displayWorkItems().slice(0, 6).map(item => <RecentWorkCard key={item.id} item={item} />)}
      </div>
    </section>
  </ProductContent></div>;
}
