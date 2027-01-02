"use client";

import { memo, useEffect, useRef } from "react";
import {
  Button, ConversationMessage, ConversationProgress, ConversationTranscript, EmptyState, Icon, Stack,
} from "@vxture/design-system";
import type { ConsultationAnswer } from "./contracts";
import type { TurnView } from "./turn-details";

export type ConsultationTurn = { question: string; answer: ConsultationAnswer };

export const ConsultationTranscript = memo(function ConsultationTranscript({ conversationId, turns, pendingQuestion, onDetails }: {
  conversationId: string;
  turns: readonly ConsultationTurn[];
  pendingQuestion?: string;
  onDetails: (turn: number, view: TurnView, source?: string) => void;
}) {
  const transcript = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [conversationId, turns.length, pendingQuestion]);

  return <ConversationTranscript ref={transcript} aria-label="咨询对话记录" className="mx-auto w-full max-w-panel-lg">
      {turns.length === 0 && !pendingQuestion && <EmptyState icon="sparkles" title="想研究什么问题？" description="提问后，可在关联资料中核对回答引用的材料。" />}
      {turns.map(({ question, answer }, index) => <Stack key={index} gap="sm">
        <ConversationMessage role="user" author="你"><p className="wrap-anywhere">{question}</p></ConversationMessage>
        <ConversationMessage role="assistant" author="专业咨询"><Stack gap="sm">
          {answer.paragraphs.length ? answer.paragraphs.map((paragraph, p) => <div key={p} className="wrap-anywhere">
            {paragraph.text} <span className="inline-flex flex-wrap gap-2xs">{paragraph.citations.map(source => <Button key={source} size="sm" variant="secondary"
              aria-label={`查看引证 ${source}`} onClick={() => onDetails(index, "sources", source)}>{source}</Button>)}</span>
          </div>) : <p>{answer.gaps[0]}</p>}
          {(answer.sources.length > 0 || answer.gaps.length > 0) && <div><Button size="sm" variant="ghost" onClick={() =>
            onDetails(index, answer.sources.length ? "sources" : "tasks")}>
            <Icon name={answer.sources.length ? "book-open" : "list-checks"} size="sm" />
            {answer.sources.length ? `${answer.sources.length} 条来源` : "查看待核对项"}
          </Button></div>}
        </Stack></ConversationMessage>
      </Stack>)}
      {pendingQuestion && <><ConversationMessage role="user" author="你"><p>{pendingQuestion}</p></ConversationMessage>
        <ConversationProgress>正在检索资料并整理回答</ConversationProgress></>}
    </ConversationTranscript>;
});
