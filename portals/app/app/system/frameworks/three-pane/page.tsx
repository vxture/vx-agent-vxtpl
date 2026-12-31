"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle, ConversationMessage,
  DetailList, DetailRow, ScrollArea, ShellContentRegion, ShellPanelRow, Stack, StatusBadge,
} from "@vxture/design-system";
import { ButtonLink } from "../../../ds";
import { ThreePaneWorkspace, useThreePaneWorkspace } from "../../../framework/page-templates";
import { threePanePreviewPath } from "../../../framework/preview-catalog";
import { productRoutes } from "../../../framework/product-experience";

const sections = [
  {
    key: "overview", title: "Release overview", icon: "clipboard",
    description: "Review the supplier portal release before inviting the pilot group.",
    status: "In review", owner: "Delivery team", nextStep: "Confirm the pilot access list",
    question: "What should I review first?",
    answer: "Confirm that the pilot group can sign in and complete a supplier submission. Keep a record of the result for the release owner.",
  },
  {
    key: "evidence", title: "Evidence", icon: "file-text",
    description: "Check the acceptance notes and sign-in results for the pilot.",
    status: "Ready to review", owner: "Verification team", nextStep: "Attach the sign-in results",
    question: "What evidence is still needed?",
    answer: "Add the sign-in results for a pilot member and a user outside the pilot. Record the expected outcome alongside each result.",
  },
  {
    key: "handover", title: "Handover", icon: "list-checks",
    description: "Make the support path and rollback owner available to the pilot team.",
    status: "Pending", owner: "Operations team", nextStep: "Confirm the support contact",
    question: "What should the pilot team receive?",
    answer: "Share the support contact and the rollback owner. Include the release checklist so the team can see what has already been verified.",
  },
] as const;

export default function ThreePanePreview() {
  const section = useSearchParams().get("section");
  const current = sections.find(item => item.key === section) ?? sections[0];
  const panels = useThreePaneWorkspace();

  return <ThreePaneWorkspace panels={panels}
    left={{
      title: "Navigation", label: "Release navigation", icon: "squares-four",
      expandLabel: "Open release navigation", collapseLabel: "Collapse release navigation",
      closeLabel: "Close release navigation",
      content: <nav aria-label="Release sections">
        {sections.map(item => <ShellPanelRow key={item.key}
          href={`${threePanePreviewPath}?section=${item.key}`} linkComponent={Link}
          icon={item.icon} label={item.title} active={item === current}
          aria-current={item === current ? "page" : undefined} chevron={false}
          onClick={() => panels.dismissDrawer("left")} />)}
      </nav>,
    }}
    main={{
      title: current.title, label: "Release review",
      actions: <ButtonLink href={productRoutes.consultation} size="sm" variant="ghost">Consultation</ButtonLink>,
      content: <ScrollArea className="min-h-0 flex-1" scrollbarAppearance="hint">
        <ShellContentRegion>
          <Card className="mx-auto w-full max-w-panel-lg">
            <CardHeader>
              <CardTitle>Supplier portal pilot</CardTitle>
              <CardDescription>{current.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <DetailList labelWidth="compact">
                <DetailRow label="Owner">{current.owner}</DetailRow>
                <DetailRow label="Status"><StatusBadge tone="neutral">{current.status}</StatusBadge></DetailRow>
                <DetailRow label="Next step">{current.nextStep}</DetailRow>
              </DetailList>
            </CardContent>
          </Card>
        </ShellContentRegion>
      </ScrollArea>,
    }}
    right={{
      title: "Sample assistant", label: "Review assistant", icon: "chat-circle",
      expandLabel: "Open review assistant", collapseLabel: "Collapse review assistant",
      closeLabel: "Close review assistant",
      content: <Stack gap="sm">
        <ConversationMessage role="user" author="You">{current.question}</ConversationMessage>
        <ConversationMessage role="assistant" author="Review assistant">{current.answer}</ConversationMessage>
      </Stack>,
    }} />;
}
