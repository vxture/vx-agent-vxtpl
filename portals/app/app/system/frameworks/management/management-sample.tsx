"use client";

import { useState } from "react";
import Link from "next/link";
import type { DataTableColumn } from "@vxture/design-system";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
  Button, Checkbox, DataTable, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
  DialogTrigger, Icon, Input, Stack, ViewHeader,
} from "@vxture/design-system";
import { ButtonLink } from "../../../ds";
import { ListPageTemplate } from "../../../framework/page-templates";
import { productRoutes } from "../../../framework/product-experience";
import { frameworkSamples, managementPages } from "../../../framework/preview-catalog";

type SampleMode = typeof managementPages[number]["key"];
type SampleRow = typeof frameworkSamples[number];

const columns: readonly DataTableColumn<SampleRow>[] = [
  { id: "name", header: "Framework", cell: row => <Link className="font-medium text-primary-text no-underline" href={row.href}>{row.title}</Link> },
  { id: "structure", header: "Structure", cell: row => row.summary },
];

export function ManagementSample({ mode }: { mode: SampleMode }) {
  const page = managementPages.find(item => item.key === mode)!;
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<readonly string[]>([]);
  const query = filter.trim().toLowerCase();
  const rows = frameworkSamples.filter(row => `${row.title} ${row.summary}`.toLowerCase().includes(query));

  // The DS selection column always includes page-level select all.
  const tableColumns: readonly DataTableColumn<SampleRow>[] = mode === "select" ? [
    { id: "select", header: "Select", align: "center", width: "xs",
      cell: row => <Checkbox checked={selected.includes(row.key)} aria-label={`Select ${row.title}`}
        onCheckedChange={checked => setSelected(keys => checked ? [...keys, row.key] : keys.filter(key => key !== row.key))} /> },
    ...columns,
  ] : columns;

  return (
    <ListPageTemplate
      header={<Stack gap="sm">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbLink href={productRoutes.frameworks}>Framework catalogue</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>{page.title}</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <ViewHeader title={page.title} description={page.summary} action={
          <Dialog>
            <DialogTrigger render={<Button type="button" variant="outline" size="sm" />}>Table guide</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Table guide</DialogTitle>
                <DialogDescription>Bulk selection applies to the filtered rows and preserves selections outside the filter.</DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        } />
        <nav className="flex flex-wrap gap-xs sm:hidden" aria-label="Table examples">
          {managementPages.map(item => (
            <Button key={item.key} size="sm" variant={item.key === mode ? "secondary" : "ghost"} nativeButton={false}
              render={<Link href={item.href} aria-current={item.key === mode ? "page" : undefined} />}>
              {item.title}
            </Button>
          ))}
        </nav>
      </Stack>}
      filters={<Stack gap="xs">
        <Input className="max-w-xs" aria-label="Filter frameworks" placeholder="Filter frameworks" value={filter}
          onChange={event => setFilter(event.target.value)} />
        <p role="status" className="text-body-small text-muted-foreground">
          {rows.length} {rows.length === 1 ? "result" : "results"}{mode !== "catalog" && ` \u00b7 ${selected.length} selected`}
        </p>
      </Stack>}
      table={<DataTable<SampleRow> rows={rows} columns={tableColumns} indexStart={1} rowKey={row => row.key}
        selectedKeys={mode === "bulk" ? selected : undefined}
        onSelectionChange={mode === "bulk" ? setSelected : undefined}
        labels={{ selectAll: "Select all visible rows", deselectAll: "Deselect all visible rows", selectRow: "Select row", rowActions: "Details" }}
        rowActions={row => <Dialog>
          <DialogTrigger render={<Button type="button" variant="ghost" size="icon-default"
            aria-label={`About ${row.title}`}><Icon name="info" size="sm" /></Button>} />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{row.title}</DialogTitle>
              <DialogDescription>{row.summary}</DialogDescription>
            </DialogHeader>
            <div><ButtonLink href={row.href} variant="outline" size="sm">Open {row.title}</ButtonLink></div>
          </DialogContent>
        </Dialog>}
      />}
    />
  );
}
