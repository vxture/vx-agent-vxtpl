"use client";

import { useState } from "react";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Icon } from "../ds";
import { WorkTime } from "./work-time";

/** Shared card metadata + persistent actions; DS owns buttons and menu behavior. */
export function CollectionCardFooter({ title, timestamp, timestampLabel, action }: {
  title: string;
  timestamp?: string;
  timestampLabel: string;
  action?: { href: string; label: string; ariaLabel: string };
}) {
  const [notice, setNotice] = useState("");
  return <footer className="collection-card-footer card-action-row">
    <span className="collection-card-footer-meta"><span>{timestampLabel}</span><span aria-hidden>·</span><span>{timestamp ? <WorkTime iso={timestamp} /> : "—"}</span></span>
    {action && <div className="collection-card-footer-actions">
      <Button asChild variant="ghost" size="default"><a href={action.href} aria-label={action.ariaLabel}>{action.label}<Icon name="arrow-right" size="sm" aria-hidden="true" /></a></Button>
      <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-default" aria-label={`${title}的更多操作`}><Icon name="dots-three" size="sm" aria-hidden="true" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild><a href={action.href} target="_blank" rel="noopener noreferrer">在新标签页打开</a></DropdownMenuItem>
          <DropdownMenuItem onSelect={() => { void navigator.clipboard.writeText(new URL(action.href, window.location.href).href).then(() => setNotice("链接已复制"), () => setNotice("无法复制链接，请重试")); }}>复制链接</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>}
    <span className="sr-only" role="status">{notice}</span>
  </footer>;
}
