"use client";

import { useEffect, useState } from "react";
import { Button, Collapsible, CollapsibleContent, CollapsibleTrigger, Stack } from "../ds";
import { conversationTitle, journalKey, restoreJournal, type AssistantConversation } from "./assistant-journal";

/** Old offline tab data is readable without importing it as server-authorized work. */
export function LegacyAssistantHistory() {
  const [conversations, setConversations] = useState<AssistantConversation[]>([]);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(journalKey("development"));
      if (saved) setConversations(restoreJournal(saved).conversations.filter(item => item.draft || item.turns.length));
    } catch { /* A malformed local archive cannot prevent the verification page from loading. */ }
  }, []);
  if (!conversations.length) return null;

  return <Collapsible>
    <CollapsibleTrigger render={<Button type="button" size="sm" variant="ghost" />}>旧版本地助手记录</CollapsibleTrigger>
    <CollapsibleContent>
      <Stack gap="md">
        {conversations.map(item => <Collapsible key={item.id}>
          <CollapsibleTrigger render={<Button type="button" size="sm" variant="ghost" className="max-w-full overflow-hidden" />}>
            <span className="truncate">{conversationTitle(item)}</span>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Stack gap="sm" className="px-sm">
              {item.turns.map(turn => <div key={turn.id} className="whitespace-pre-wrap break-words">
                <p>{turn.prompt}</p>
                <p className="text-muted-foreground">{turn.state === "received" ? turn.reply.message.content
                  : turn.state === "failed" ? turn.message : "结果待确认"}</p>
              </div>)}
              {item.draft && <p className="whitespace-pre-wrap break-words">未发送草稿 · {item.draft}</p>}
            </Stack>
          </CollapsibleContent>
        </Collapsible>)}
      </Stack>
    </CollapsibleContent>
  </Collapsible>;
}
