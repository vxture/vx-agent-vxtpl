/**
 * Business framework sample with a draft and optional region slots.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Page
 * @author AI-Generated
 * @date 2026-11-25
 */

"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Icon } from "../../../ds";
import { BusinessPageHeader } from "../../../framework/business-page-header";
import { InlinePerson } from "../../../framework/inline-person";
import { ProductHeader } from "../../../framework/product-chrome";
import { productRoutes } from "../../../framework/product-experience";
import type { ProductContentWidth } from "../../../framework/product-content";
import { WorkspaceRegions } from "../../../framework/workspace-regions";
import { frameworkSamples } from "../catalog";

export default function BusinessSample() {
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [width, setWidth] = useState<ProductContentWidth>("default");
  const [nested, setNested] = useState(true);
  const [draft, setDraft] = useState("");
  const [savedDraft, setSavedDraft] = useState<string>();

  return (
    <WorkspaceRegions
      width={width}
      contentLayout="business"
      renderHeader={(actions) => <ProductHeader workspace actions={actions} />}
      left={{
        title: "Resources",
        open: leftOpen,
        onOpenChange: setLeftOpen,
        showHeading: true,
        content: (
          <div className="workspace-region-content">
            <ul className="framework-resource-list">
              {frameworkSamples.map((item) => (
                <li key={item.key}><Link href={item.href} aria-current={item.key === "business" ? "page" : undefined}>{item.title}</Link></li>
              ))}
            </ul>
          </div>
        ),
      }}
      right={{
        title: "Properties",
        open: rightOpen,
        onOpenChange: setRightOpen,
        showHeading: true,
        content: (
          <div className="workspace-region-content">
            <dl className="product-scope-details">
              <div><dt>Draft characters</dt><dd>{draft.length}</dd></div>
              <div><dt>Content width limit</dt><dd>{width === "wide" ? "1920" : width === "narrow" ? "1280" : "1536"}px</dd></div>
            </dl>
          </div>
        ),
      }}
    >
      <BusinessPageHeader
        icon="file-text"
        title="Business workspace"
        description="Keep resources, drafts and context in one workspace."
        parent={nested ? { href: productRoutes.frameworks, label: "Framework catalogue" } : undefined}
        action={(
          <Button type="button" size="default" disabled={!draft || draft === savedDraft} onClick={() => setSavedDraft(draft)}>
            <Icon name="save" size="sm" aria-hidden="true" />
            Save draft
          </Button>
        )}
      />
      <div className="workspace-preview-controls" role="group" aria-label="Framework preview">
        <label>
          Page level
          <select value={nested ? "nested" : "top-level"} onChange={(event) => setNested(event.currentTarget.value === "nested")}>
            <option value="top-level">Top level</option>
            <option value="nested">Nested</option>
          </select>
        </label>
        <label>
          Content width
          <select value={width} onChange={(event) => {
            const value = event.currentTarget.value;
            setWidth(value === "narrow" || value === "wide" ? value : "default");
          }}>
            <option value="narrow">1280px</option>
            <option value="default">1536px</option>
            <option value="wide">1920px</option>
          </select>
        </label>
      </div>
      <section className="workspace-draft" aria-labelledby="draft-title">
        <h2 id="draft-title">Draft</h2>
        <p className="workspace-draft-byline">Sample author <InlinePerson name="Vxtpl Design Team" picture="/logo.svg" /></p>
        <label className="sr-only" htmlFor="framework-draft">Draft text</label>
        <textarea id="framework-draft" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Enter a draft" />
        <p className="workspace-draft-byline" role="status">{savedDraft !== undefined && savedDraft === draft ? "Draft saved in this preview." : ""}</p>
      </section>
    </WorkspaceRegions>
  );
}
