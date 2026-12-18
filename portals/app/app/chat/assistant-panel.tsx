"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AgentAvatar, Banner, Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  EmptyState, Icon, InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea, Popover, PopoverContent,
  PopoverTrigger, ShellIconButton, ShellPanelContext, ShellPanelRow, ShellPanelSection, ShellPanelToolbar, StatusBadge,
} from "../ds";
import { type useAssistantConversations } from "./assistant-conversations";
import { conversationTitle } from "./assistant-journal";
import { handleChatComposerKey, isChatEscapeKey } from "./chat-keyboard";
import { DOCUMENT_CONVERSION_SKILL, MAX_MESSAGE_LENGTH, WEB_SEARCH_SKILL } from "./types";
import type { ChatContext } from "./client";
import "./assistant-panel.css";

const skillLabels: Record<string, string> = {
  [DOCUMENT_CONVERSION_SKILL]: "文档转换",
  [WEB_SEARCH_SKILL]: "网页搜索",
};

const modeLabels = {
  confirm: "逐项确认",
  direct: "对话直发",
};
type Mode = keyof typeof modeLabels;

export function AssistantPanel({ chat, context, blocked, actions, onClose }: {
  chat: ReturnType<typeof useAssistantConversations>;
  context: ChatContext | null;
  blocked: boolean;
  actions: ReactNode;
  onClose?: () => void;
}) {
  const [mode, setMode] = useState<Mode>("confirm");
  const [skill, setSkill] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [review, setReview] = useState<{ prompt: string; endpoint: string; skill?: string } | null>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const { active } = chat;
  const busy = active?.turns.at(-1)?.state === "pending";
  const unknown = active?.turns.at(-1)?.state === "unknown";
  const recentTurns = blocked ? undefined : active?.turns;
  const endpoint = context?.models.find(item => item.code === context.defaultModelCode && item.allowed)
    ?? context?.models.find(item => item.allowed);
  const skillOptions = context?.skills.filter(item => Object.hasOwn(skillLabels, item.code)) ?? [];
  const allowedSkill = skillOptions.find(item => item.code === skill && item.allowed)?.code;
  const canSend = !blocked && !busy && !unknown && Boolean(endpoint && active?.draft.trim()) && (!skill || Boolean(allowedSkill));

  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [recentTurns]);
  useEffect(() => {
    if (blocked) {
      setReview(null);
      setHistoryOpen(false);
    }
  }, [blocked]);

  return (
    <section className="assistant-panel" aria-label="小影对话" onKeyDown={event => {
      if (!onClose || review || historyOpen || !isChatEscapeKey(event)) return;
      event.preventDefault();
      onClose();
    }}>
      <ShellPanelToolbar title="小影" lead={<AgentAvatar size="md" running={busy} />}
        overflowLabel="更多操作"
        titleAside={<Popover>
          <PopoverTrigger render={<Button variant="ghost" size="sm" disabled={blocked || busy || unknown}
            aria-label={`确认模式：${modeLabels[mode]}`}>{modeLabels[mode]}</Button>} />
          <PopoverContent align="start" width="sm">
            <ShellPanelSection title="确认模式">
              <ShellPanelRow label={modeLabels.confirm} active={mode === "confirm"} onClick={() => setMode("confirm")} />
              <ShellPanelRow label={modeLabels.direct} active={mode === "direct"} onClick={() => setMode("direct")} />
              <p className="text-body-small text-muted-foreground">运行技能始终需要确认。</p>
            </ShellPanelSection>
          </PopoverContent>
        </Popover>}
        actions={<>
          <ShellIconButton icon="plus" label="新对话" disabled={!active || blocked || busy} onClick={chat.start} />
          <Popover open={!blocked && historyOpen} onOpenChange={setHistoryOpen}>
            <PopoverTrigger render={<ShellIconButton icon="clock-counter-clockwise" label="对话历史" disabled={!active || blocked || busy} />} />
            <PopoverContent align="end" width="md">
              <ShellPanelSection title="本标签页对话">
                {chat.conversations.map(item => <ShellPanelRow key={item.id} label={conversationTitle(item)}
                  active={item.id === active?.id} onClick={() => { chat.select(item.id); setHistoryOpen(false); }} />)}
              </ShellPanelSection>
            </PopoverContent>
          </Popover>
          {actions}
        </>} />
      <ShellPanelContext lead={<Icon name="map-pin" size="sm" />} title="对话范围"
        actions={context?.atlasSource === "mock" && !blocked ? <StatusBadge tone="neutral" icon={false}>本地样例</StatusBadge> : undefined}>
        {blocked ? "正在核验工作空间" : "对话范围：当前工作空间"}
      </ShellPanelContext>
      <div className="assistant-panel-messages" ref={transcript} role="log" aria-label="对话消息">
        {!recentTurns?.length && <EmptyState icon="sparkles" title="想先处理哪件事？"
          description="说明你的目标，小影会和你一起梳理。" />}
        {recentTurns?.map(turn => (
          <article key={turn.id} className="flex flex-col gap-sm">
            <p className="assistant-panel-prompt whitespace-pre-wrap break-words">{turn.prompt}</p>
            {turn.state === "received" && <p className="whitespace-pre-wrap break-words">{turn.reply.message.content}</p>}
            {turn.state === "pending" && <p className="text-muted-foreground">正在等待回复…</p>}
            {turn.state === "failed" && <p className="text-destructive">{turn.message}</p>}
            {turn.state === "unknown" && <Banner tone="warning" title="未取得这次请求的最终回执"
              description="草稿仍保留在本标签页。可新建对话继续其他工作。" />}
          </article>
        ))}
      </div>
      <form className="assistant-panel-composer" onSubmit={event => {
        event.preventDefault();
        if (!canSend || !endpoint || !active) return;
        const prompt = active.draft.trim();
        if (mode === "confirm" || allowedSkill) setReview({ prompt, endpoint: endpoint.code, skill: allowedSkill });
        else void chat.send(prompt, endpoint.code);
      }}>
        {chat.storageError && <p role="alert" className="text-body-small text-destructive">{chat.storageError}</p>}
        <InputGroup appearance="composer" aria-label="编写消息">
          <InputGroupTextarea aria-label="给小影发消息" placeholder="给小影发消息"
            value={blocked ? "" : active?.draft ?? ""} readOnly={blocked || !active || busy || unknown}
            onChange={event => chat.setDraft(event.target.value)} onKeyDown={event => handleChatComposerKey(event, canSend)}
            rows={3} maxLength={MAX_MESSAGE_LENGTH} />
          <InputGroupAddon align="block-end">
            <Popover>
              <PopoverTrigger render={<Button variant="ghost" size="sm" disabled={blocked || busy || unknown || !skillOptions.length}>
                <Icon name="sparkles" size="sm" />{skill ? skillLabels[skill] : "技能"}
              </Button>} />
              <PopoverContent align="start" width="sm">
                <ShellPanelSection title="选择技能">
                  <ShellPanelRow label="普通对话" active={!skill} onClick={() => setSkill("")} />
                  {skillOptions.map(item => <ShellPanelRow key={item.code} label={skillLabels[item.code]}
                    active={skill === item.code} disabled={!item.allowed} onClick={() => setSkill(item.code)} />)}
                </ShellPanelSection>
              </PopoverContent>
            </Popover>
            <Button type="button" variant="ghost" size="icon-sm" aria-disabled="true" aria-label="附件上传，规划中" title="附件上传，规划中">
              <Icon name="paperclip" size="sm" />
            </Button>
            <Button type="button" variant="ghost" size="icon-sm" aria-disabled="true" aria-label="语音输入，规划中" title="语音输入，规划中">
              <Icon name="microphone" size="sm" />
            </Button>
            <InputGroupButton className="ml-auto" type="submit" size="icon-sm" aria-label="发送" disabled={!canSend}>
              <Icon name="arrow-up" size="sm" />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
      <Dialog open={Boolean(review && !blocked)} onOpenChange={open => { if (!open) setReview(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认发送</DialogTitle>
            <DialogDescription>{review?.skill
              ? `使用 ${skillLabels[review.skill]} 和 Atlas 处理本条消息。`
              : "使用 Atlas 处理本条消息。"}</DialogDescription>
          </DialogHeader>
          <p className="max-h-40 overflow-auto whitespace-pre-wrap break-words text-body">{review?.prompt}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReview(null)}>返回编辑</Button>
            <Button disabled={!canSend || !review || review.endpoint !== endpoint?.code || review.skill !== allowedSkill}
              onClick={() => {
                if (!review || !canSend) return;
                setReview(null);
                void chat.send(review.prompt, review.endpoint, review.skill);
              }}>确认执行</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
