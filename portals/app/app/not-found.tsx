/**
 * Product-level missing page with a safe return action.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Page
 * @author AI-Generated
 * @date 2026-11-25
 */

import { ButtonLink } from "./ds";
import { ProductContent } from "./framework/product-content";
import { productRoutes } from "./framework/product-experience";
import { ResultPageTemplate } from "./framework/page-templates";

export default function NotFound() {
  return (
    <ProductContent>
      <ResultPageTemplate title="页面不可用"
        description="页面可能已移动，或当前工作空间无法访问。"
        actions={<ButtonLink href={productRoutes.home}>返回工作首页</ButtonLink>} />
    </ProductContent>
  );
}
