/**
 * Route error state with an explicit retry.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Page
 * @author AI-Generated
 * @date 2026-11-25
 */

"use client";

import { Button, ButtonLink, ViewHeader } from "./ds";
import { ProductContent } from "./framework/product-content";
import { productRoutes } from "./framework/product-experience";

export default function RouteError({ reset }: { reset: () => void }) {
  return (
    <ProductContent>
      <ViewHeader title="Could not load this page" action={(
        <div className="flex flex-wrap gap-xs">
          <Button onClick={reset}>Try again</Button>
          <ButtonLink variant="ghost" href={productRoutes.home}>Back to workspace</ButtonLink>
        </div>
      )} />
    </ProductContent>
  );
}
