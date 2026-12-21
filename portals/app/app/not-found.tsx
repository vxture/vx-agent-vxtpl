/**
 * Product-level missing page with a safe return action.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Page
 * @author AI-Generated
 * @date 2026-11-25
 */

import { ButtonLink, ViewHeader } from "./ds";
import { ProductContent } from "./framework/product-content";
import { productRoutes } from "./framework/product-experience";

export default function NotFound() {
  return (
    <ProductContent>
      <ViewHeader title="Page unavailable"
        description="This page may have moved or may be unavailable in the current workspace."
        action={<ButtonLink href={productRoutes.home}>Back to workspace</ButtonLink>} />
    </ProductContent>
  );
}
