/**
 * Paginated list of personal work available to the current workspace.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Page
 * @author AI-Generated
 * @date 2026-11-25
 */

import { requireProductPage, type ProductPageQuery } from "../../../access/require-product-page";
import { ButtonLink } from "../../../ds";
import {
  EmptyState, Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious, ViewHeader,
} from "@vxture/design-system";
import { ListPageTemplate, RecentWorkGrid } from "../../../framework/page-templates";
import { productRoutes } from "../../../framework/product-experience";
import { ALL_WORK_PAGE_SIZE, toFrameworkWorkItem } from "../../../framework/recent-work";
import { readRecentWork } from "../../../framework/recent-work.server";

export const dynamic = "force-dynamic";

export default async function AllWorkPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.work, searchParams);
  const { page: query } = await searchParams;
  const page = typeof query === "string" && /^[1-9]\d{0,7}$/.test(query) ? Number(query) : 1;
  const work = await readRecentWork(ALL_WORK_PAGE_SIZE, (page - 1) * ALL_WORK_PAGE_SIZE);

  return (
    <ListPageTemplate
      header={<ViewHeader key="header" title="全部工作" action={<ButtonLink variant="ghost" href={productRoutes.home}>返回工作首页</ButtonLink>} />}
      table={work.status === "ready" && work.items.length > 0
        ? (
          <section key="results" className="@container" aria-label="工作记录">
            <RecentWorkGrid items={work.items.map(toFrameworkWorkItem)} />
          </section>
        ) : <EmptyState key="results" variant="inline" icon="clipboard" title={
          work.status === "unavailable" ? "暂时无法读取工作记录"
            : work.status === "locked" ? "当前工作空间没有可查看的工作记录" : "这一页没有工作记录"
        } />}
      footer={work.status === "ready" && (page > 1 || work.more) ? (
        <Pagination key="pagination" aria-label="工作分页">
          <PaginationContent>
            {page > 1 && <PaginationItem><PaginationPrevious aria-label="上一页" href={`${productRoutes.work}?page=${page - 1}`}>上一页</PaginationPrevious></PaginationItem>}
            {work.more && <PaginationItem><PaginationNext aria-label="下一页" href={`${productRoutes.work}?page=${page + 1}`}>下一页</PaginationNext></PaginationItem>}
          </PaginationContent>
        </Pagination>
      ) : undefined}
    />
  );
}
