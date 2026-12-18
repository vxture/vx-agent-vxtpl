/**
 * Business page heading with optional parent navigation.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Component
 * @author AI-Generated
 * @date 2026-11-28
 */

import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Icon,
  ViewHeader,
} from "../ds";

type ParentPage = { readonly href: string; readonly label: string };

interface BusinessPageHeaderProps extends Omit<ComponentProps<typeof ViewHeader>, "action" | "title"> {
  readonly title: string;
  readonly action?: ReactNode;
  readonly parent?: ParentPage;
  readonly navigationLabel?: string;
  readonly backLabel?: string;
}

export function BusinessPageHeader({
  title,
  action,
  parent,
  navigationLabel = "Breadcrumb",
  backLabel,
  className,
  ...heading
}: BusinessPageHeaderProps) {
  return (
    <>
      {parent && (
        <Breadcrumb className="business-page-breadcrumb" aria-label={navigationLabel}>
          <Button asChild variant="ghost" size="icon-default" className="business-page-back">
            <Link href={parent.href} aria-label={backLabel ?? `Back to ${parent.label}`}>
              <Icon name="arrow-left" size="sm" aria-hidden="true" />
            </Link>
          </Button>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild><Link href={parent.href}>{parent.label}</Link></BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbPage>{title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      )}
      <ViewHeader
        {...heading}
        className={className ? `business-page-view-header ${className}` : "business-page-view-header"}
        title={title}
        action={action ? <div className="business-page-actions">{action}</div> : undefined}
      />
    </>
  );
}
