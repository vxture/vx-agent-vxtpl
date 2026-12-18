/**
 * Development routes for resource collections, details and versioned reading.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Page
 * @author AI-Generated
 * @date 2026-11-28
 */

import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Icon, StatusBadge } from "../../../ds";
import { BusinessPageHeader } from "../../../framework/business-page-header";
import { ProductHeader } from "../../../framework/product-chrome";
import { ProductContent } from "../../../framework/product-content";
import { productRoutes } from "../../../framework/product-experience";
import "./resources.css";

const resourcesPath = productRoutes.frameworks + "/resources";

const resources = [
  {
    id: "release-checklist", kind: "\u6a21\u677f", icon: "file-text", title: "\u53d1\u5e03\u9a8c\u6536\u6e05\u5355",
    description: "\u8bb0\u5f55\u5de5\u4f5c\u7a7a\u95f4\u76ee\u6807\u3001\u4e0a\u7ebf\u9a8c\u8bc1\u548c\u95ee\u9898\u53cd\u9988\u3002",
    versions: [
      { id: "2", date: "2026-11-28", sections: [
        { heading: "\u786e\u8ba4\u8303\u56f4", paragraphs: ["\u8bb0\u5f55\u4ea7\u54c1\u3001\u5de5\u4f5c\u7a7a\u95f4\u548c\u672c\u6b21\u6539\u52a8\u8303\u56f4\u3002"] },
        { heading: "\u6267\u884c\u9a8c\u6536", paragraphs: ["\u590d\u6838\u5de5\u4f5c\u9996\u9875\u3001\u4e1a\u52a1\u9875\u9762\u548c\u6388\u6743\u72b6\u6001\uff0c\u8bb0\u5f55\u7ed3\u8bba\u4e0e\u8d1f\u8d23\u4eba\u3002", "\u5bf9\u8ba1\u91cf\u8c03\u7528\u4fdd\u7559\u8bf7\u6c42\u548c\u56de\u6267\u7f16\u53f7\u3002"] },
        { heading: "\u53d1\u5e03\u8bb0\u5f55", paragraphs: ["\u786e\u8ba4\u53d8\u66f4\u3001\u9a8c\u6536\u7ed3\u8bba\u548c\u56de\u6eda\u5165\u53e3\u540e\u518d\u5b89\u6392\u53d1\u5e03\u3002"] },
      ] },
      { id: "1", date: "2026-11-26", sections: [
        { heading: "\u786e\u8ba4\u8303\u56f4", paragraphs: ["\u8bb0\u5f55\u672c\u6b21\u6539\u52a8\u8303\u56f4\u3002"] },
        { heading: "\u6267\u884c\u9a8c\u6536", paragraphs: ["\u6838\u5bf9\u4e3b\u8981\u9875\u9762\u548c\u6388\u6743\u72b6\u6001\u3002"] },
      ] },
    ],
  },
  {
    id: "workspace-handbook", kind: "\u77e5\u8bc6", icon: "book-open", title: "\u5de5\u4f5c\u7a7a\u95f4\u4f7f\u7528\u7ea6\u5b9a",
    description: "\u4ecb\u7ecd\u5de5\u4f5c\u7a7a\u95f4\u5bfc\u822a\u3001\u8d44\u6599\u5f15\u7528\u548c\u534f\u4f5c\u65b9\u5f0f\u3002",
    versions: [
      { id: "1", date: "2026-11-27", sections: [
        { heading: "\u5f53\u524d\u7a7a\u95f4", paragraphs: ["\u4ece\u9876\u90e8\u7ec4\u7ec7\u4e0e\u7a7a\u95f4\u5165\u53e3\u786e\u8ba4\u5f53\u524d\u8303\u56f4\uff0c\u518d\u67e5\u627e\u83b7\u6388\u6743\u7684\u8d44\u6599\u3002"] },
        { heading: "\u5f15\u7528\u8d44\u6599", paragraphs: ["\u9009\u62e9\u9700\u8981\u5f15\u7528\u7684\u7248\u672c\uff0c\u628a\u6807\u9898\u548c\u539f\u59cb\u5165\u53e3\u4e00\u8d77\u5199\u5165\u5de5\u4f5c\u8bb0\u5f55\u3002"] },
      ] },
    ],
  },
] as const;

type Resource = (typeof resources)[number];
type ResourceVersion = Resource["versions"][number];

function resourceUrl(resource: Resource, version?: string, source = false) {
  const query = new URLSearchParams({ item: resource.id });
  if (version) query.set("version", version);
  if (source) query.set("view", "source");
  return resourcesPath + "?" + query;
}

function VersionBadge({ current }: { current: boolean }) {
  return <StatusBadge tone={current ? "success" : "neutral"}>{current ? "\u5f53\u524d\u7248\u672c" : "\u5386\u53f2\u7248\u672c"}</StatusBadge>;
}

function ResourceCollection({ filter }: { filter?: string }) {
  const filtered = resources.filter(({ kind }) => !filter || kind === filter);
  return (
    <>
      <BusinessPageHeader icon="folder" title={"\u8d44\u6599\u4e0e\u6a21\u677f"} description={"\u6309\u8d44\u6599\u7c7b\u578b\u67e5\u627e\u5de5\u4f5c\u7a7a\u95f4\u7684\u6587\u6863\u6837\u4f8b\u3002"} />
      <nav className="resource-filter" aria-label={"\u8d44\u6599\u7b5b\u9009"}>
        {[{ value: "", label: "\u5168\u90e8" }, { value: "\u6a21\u677f", label: "\u6a21\u677f" }, { value: "\u77e5\u8bc6", label: "\u77e5\u8bc6" }].map(({ value, label }) => (
          <Button size="default" variant={filter === value || !filter && !value ? "secondary" : "ghost"} asChild key={value}>
            <Link href={value ? resourcesPath + "?kind=" + encodeURIComponent(value) : resourcesPath}
              aria-current={filter === value || !filter && !value ? "page" : undefined}>
              {label}
            </Link>
          </Button>
        ))}
      </nav>
      <div className="resource-sample-grid">
        {filtered.map((resource) => (
          <article className="resource-sample-card" key={resource.id}>
            <header>
              <Icon name={resource.icon} size="md" aria-hidden="true" />
              <h2>{resource.title}</h2>
              <StatusBadge tone="neutral">{resource.kind}</StatusBadge>
            </header>
            <p>{resource.description}</p>
            <footer className="card-action-row resource-card-action">
              <span>{"v" + resource.versions[0].id}</span>
              <Button size="default" variant="ghost" asChild><Link href={resourceUrl(resource)} aria-label={"\u67e5\u770b" + resource.title + "\u8be6\u60c5"}>{"\u8be6\u60c5"}</Link></Button>
            </footer>
          </article>
        ))}
      </div>
    </>
  );
}

function ResourceDetails({ resource }: { resource: Resource }) {
  return (
    <>
      <BusinessPageHeader icon={resource.icon} title={resource.title} description={resource.description}
        parent={{ href: resourcesPath, label: "\u8d44\u6599\u4e0e\u6a21\u677f" }} navigationLabel={"\u9762\u5305\u5c51"} backLabel={"\u8fd4\u56de\u8d44\u6599\u4e0e\u6a21\u677f"}
        action={<Button asChild size="default"><Link href={resourceUrl(resource, resource.versions[0].id)}>{"\u6253\u5f00\u5f53\u524d\u7248\u672c"}</Link></Button>}
      />
      <dl className="resource-sample-meta">
        <div><dt>{"\u8d44\u6599\u7c7b\u578b"}</dt><dd>{resource.kind}</dd></div>
        <div><dt>{"\u7ef4\u62a4\u8005"}</dt><dd>{"Vxtpl \u8bbe\u8ba1\u56e2\u961f"}</dd></div>
        <div><dt>{"\u6700\u8fd1\u66f4\u65b0"}</dt><dd><time dateTime={resource.versions[0].date}>{resource.versions[0].date}</time></dd></div>
      </dl>
      <section className="resource-version-section" aria-labelledby="version-heading">
        <h2 id="version-heading">{"\u7248\u672c\u8bb0\u5f55"}</h2>
        <div className="resource-sample-grid">
          {resource.versions.map((version, index) => (
            <article className="resource-sample-card" key={version.id}>
              <header><h3>{"v" + version.id}</h3><VersionBadge current={index === 0} /></header>
              <time dateTime={version.date}>{version.date}</time>
              <footer className="card-action-row resource-card-action">
                <Button size="default" variant="ghost" asChild>
                  <Link href={resourceUrl(resource, version.id)} aria-label={"\u6253\u5f00 v" + version.id}>{"\u6253\u5f00"}</Link>
                </Button>
              </footer>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function DocumentView({ resource, version, source }: { resource: Resource; version: ResourceVersion; source: boolean }) {
  const title = resource.title + " v" + version.id;
  const markdown = ["# " + title, ...version.sections.flatMap(({ heading, paragraphs }) =>
    ["## " + heading, ...paragraphs])].join("\n\n");
  return (
    <>
      <BusinessPageHeader icon={resource.icon} title={title} description={resource.description}
        parent={{ href: resourceUrl(resource), label: resource.title }} navigationLabel={"\u9762\u5305\u5c51"} backLabel={"\u8fd4\u56de" + resource.title}
        secondary={<VersionBadge current={version.id === resource.versions[0].id} />}
        action={<Button size="default" variant="outline" asChild>
          <Link href={resourceUrl(resource, version.id, !source)} scroll={false}>{source ? "\u67e5\u770b\u6b63\u6587" : "\u67e5\u770b Markdown"}</Link>
        </Button>}
      />
      {source ? <pre className="resource-document-source" tabIndex={0} aria-label="Markdown"><code>{markdown}</code></pre> : (
        <article className="resource-document-prose">
          {version.sections.map(({ heading, paragraphs }) => (
            <section key={heading}><h2>{heading}</h2>{paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</section>
          ))}
        </article>
      )}
    </>
  );
}

export default async function ResourcesSample({ searchParams }: {
  searchParams: Promise<{ item?: string; version?: string; view?: string; kind?: string }>;
}) {
  const { item, version, view, kind } = await searchParams;
  const resource = resources.find(({ id }) => id === item);
  if (item !== undefined && !resource) notFound();
  if (kind !== undefined && kind !== "\u6a21\u677f" && kind !== "\u77e5\u8bc6") notFound();

  let content;
  if (!resource) {
    content = <ResourceCollection filter={kind} />;
  } else if (version === undefined) {
    content = <ResourceDetails resource={resource} />;
  } else {
    const selected = resource.versions.find(({ id }) => id === version);
    if (!selected) notFound();
    content = <DocumentView resource={resource} version={selected} source={view === "source"} />;
  }

  return (
    <div className="product-framework">
      <ProductHeader workspace />
      <ProductContent layout="business" lang="zh-CN">{content}</ProductContent>
    </div>
  );
}
