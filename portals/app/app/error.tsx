/**
 * Route error state with an explicit retry.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Page
 * @author AI-Generated
 * @date 2026-11-25
 */

"use client";

import { Button } from "@vxture/design-system";
import { ButtonLink } from "./ds";
import { ProductContent } from "./framework/product-content";
import { productRoutes } from "./framework/product-experience";
import { ResultPageTemplate } from "./framework/page-templates";

export default function RouteError({ reset }: { reset: () => void }) {
  return (
    <ProductContent>
      <ResultPageTemplate tone="warning" title="暂时无法加载页面" actions={(
        <>
          <Button onClick={reset}>重试</Button>
          <ButtonLink variant="ghost" href={productRoutes.home}>返回工作首页</ButtonLink>
        </>
      )} />
    </ProductContent>
  );
}
