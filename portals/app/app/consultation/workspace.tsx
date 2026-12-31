"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger, Banner, Button, ConversationComposer,
  ConversationComposerActions, ConversationMessage, ConversationProgress, ConversationTranscript, Drawer, EmptyState,
  Field, FieldGroup, FieldLabel, Input, InputGroupTextarea, NativeSelect, PanelCard, ScrollArea, SegmentedControl,
  ShellContentRegion, ShellIconButton, ShellPanelDock, ShellPanelRow, ShellPanelToolbar, ShellSidebarFrame,
  Stack, StatusBadge, useMediaQuery,
} from "@vxture/design-system";
import { CHAT_SCOPE_HEADER } from "../chat/types";
import { useProductSession } from "../session-control";
import type { ConsultationAnswer, RetrievalStatus } from "./contracts";
import { CONSULTATION_MAX_LENGTH, CONSULTATION_PATH } from "./contracts";
import { sampleAnswer, sampleConversations } from "./sample";

type Turn = { question: string; answer: ConsultationAnswer };
type Conversation = { id: string; project: string; title: string; turns: Turn[]; draft: string; webQuery: string; knowledgeQuery: string; completed: string[] };
type Project = { id: string; name: string };
const initialProjects: Project[] = [{ id: "supplier", name: "供应商合同研究" }, { id: "policy", name: "制度发布评估" }];
const statusText: Record<RetrievalStatus, string> = { found: "已找到来源", empty: "无匹配来源", unavailable: "暂不可用", denied: "无读取权限", skipped: "本轮未检索" };
const inputLimit = CONSULTATION_MAX_LENGTH;
const projectsLabel = "项目和会话";
const evidenceLabel = "会话关联信息";

export function ConsultationWorkspace({ scope, live }: { scope: string | null; live: boolean }) {
  const session = useProductSession();
  const current = session?.shellSnapshot?.scopeKey;
  if (live && session && (!session.authenticated || current !== scope)) {
    return <EmptyState title="会话范围已变化" description="请刷新页面后继续咨询。" />;
  }
  return <ConsultationSession key={scope} scope={scope} live={live} />;
}

function ConsultationSession({ scope, live }: { scope: string | null; live: boolean }) {
  const [projects, setProjects] = useState(initialProjects);
  const [conversations, setConversations] = useState<Conversation[]>(() => live ? [newConversation("supplier", "initial")] : sampleConversations.map(item => ({
    ...newConversation(item.project, item.id), title: item.title, turns: [{ question: item.question, answer: sampleAnswer(item.focus) }],
  })));
  const [selectedId, setSelectedId] = useState(live ? "initial" : "delivery");
  const [tab, setTab] = useState<"sources" | "tasks">("sources");
  const [selectedTurn, setSelectedTurn] = useState<number>();
  const [citation, setCitation] = useState<string>();
  const [projectName, setProjectName] = useState<string | null>(null);
  const [pending, setPending] = useState<{ id: string; question: string }>();
  const [failure, setFailure] = useState<{ id: string; message: string }>();
  const desktop = useMediaQuery("(min-width: 1024px)");
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [drawer, setDrawer] = useState<"left" | "right" | null>(null);
  const request = useRef<AbortController | null>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const citationCard = useRef<HTMLDivElement | null>(null);
  const leftToggle = useRef<HTMLButtonElement>(null);
  const rightToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => () => request.current?.abort(), []);

  const current = conversations.find(item => item.id === selectedId)!;
  const waiting = pending?.id === current.id;
  const turnIndex = selectedTurn ?? current.turns.length - 1;
  const result = current.turns[turnIndex]?.answer;
  useEffect(() => { if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight; }, [selectedId, current.turns.length, waiting]);
  const focusCitation = useCallback((node: HTMLDivElement | null) => {
    citationCard.current = node;
    if (node && (!desktop || rightOpen)) node.focus();
  }, [desktop, rightOpen]);

  function showDetails(index: number, view: "sources" | "tasks", source?: string) {
    if (source && citation === source && turnIndex === index && desktop && rightOpen) citationCard.current?.focus();
    setSelectedTurn(index);
    setTab(view);
    setCitation(source);
    if (desktop) setRightOpen(true);
    else setDrawer("right");
  }

  function update(id: string, change: (value: Conversation) => Conversation) {
    setConversations(items => items.map(item => item.id === id ? change(item) : item));
  }

  function select(id: string) {
    setSelectedId(id);
    setSelectedTurn(undefined);
    setCitation(undefined);
    setTab("sources");
  }

  function addConversation(project: string) {
    const item = newConversation(project, crypto.randomUUID());
    setConversations(items => [...items, item]);
    select(item.id);
  }

  function addProject(event: FormEvent) {
    event.preventDefault();
    if (!projectName?.trim()) return;
    const project = { id: crypto.randomUUID(), name: projectName.trim() };
    setProjects(items => [...items, project]);
    setProjectName(null);
    addConversation(project.id);
  }

  async function ask(event: FormEvent) {
    event.preventDefault();
    const question = current.draft.trim();
    if (!question || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const id = current.id;
    setFailure(undefined);
    setSelectedTurn(undefined);
    setCitation(undefined);
    setPending({ id, question });
    try {
      let answer: ConsultationAnswer;
      if (!live) answer = sampleAnswer("问题范围、现有材料和待核对的条件");
      else {
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]);
        const response = await fetch(CONSULTATION_PATH, {
          method: "POST", cache: "no-store", signal,
          headers: { "content-type": "application/json", [CHAT_SCOPE_HEADER]: scope ?? "" },
          body: JSON.stringify({ question, knowledgeQuery: current.knowledgeQuery, webQuery: current.webQuery,
            previousQuestions: current.turns.slice(-3).map(turn => turn.question) }),
        });
        const payload = await response.json();
        if (!response.ok) throw Error(consultationError(payload.error));
        answer = payload;
      }
      if (!controller.signal.aborted) update(id, item => ({ ...item, title: item.turns.length ? item.title : question.slice(0, 34),
        draft: "", turns: [...item.turns, { question, answer }] }));
    } catch (error) {
      if (!controller.signal.aborted) setFailure({ id, message: error instanceof Error && error.name === "Error" ? error.message : "本轮暂未完成，问题已保留。" });
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(undefined);
    }
  }

  const projectContent = <Stack gap="md">
    <Button size="sm" variant="outline" onClick={() => { addConversation(current.project); setDrawer(null); }}>新建会话</Button>
    <Field>
      <FieldLabel htmlFor="consultation-project">咨询项目</FieldLabel>
      <NativeSelect id="consultation-project" value={current.project} onChange={event => {
        const project = event.target.value;
        const next = conversations.find(item => item.project === project);
        if (next) select(next.id);
        else addConversation(project);
      }}>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</NativeSelect>
    </Field>
    {projectName === null ? <div><Button size="sm" variant="ghost" onClick={() => setProjectName("")}>新建项目</Button></div>
      : <form onSubmit={addProject}>
        <Stack gap="xs">
          <Input aria-label="项目名称" value={projectName} maxLength={40} onChange={event => setProjectName(event.target.value)} />
          <div className="flex flex-wrap gap-xs"><Button size="sm" type="submit" disabled={!projectName.trim()}>创建</Button><Button size="sm" variant="ghost" type="button" onClick={() => setProjectName(null)}>取消</Button></div>
        </Stack>
      </form>}
    <div>{conversations.filter(item => item.project === current.project).map(item => <ShellPanelRow key={item.id} icon="chat-circle"
      label={item.title} active={item.id === selectedId} aria-pressed={item.id === selectedId} chevron={false}
      onClick={() => { select(item.id); setDrawer(null); }} />)}</div>
  </Stack>;

  const conversationContent = <>
    <ShellPanelToolbar title={current.title} variant="conversation" />
    <ConversationTranscript ref={transcript} aria-label="咨询对话记录">
      {current.turns.length === 0 && !waiting && <EmptyState variant="inline" title="提出你的问题" description="可补充检索词，帮助定位已经授权的资料。" />}
      {current.turns.map(({ question, answer }, index) => <Stack key={index} gap="sm">
        <ConversationMessage role="user" author="你"><p className="wrap-anywhere">{question}</p></ConversationMessage>
        <ConversationMessage role="assistant" author="专业咨询"><Stack gap="sm">
          {answer.paragraphs.length ? answer.paragraphs.map((paragraph, p) => <div key={p} className="wrap-anywhere">
            {paragraph.text} <span className="inline-flex flex-wrap gap-2xs">{paragraph.citations.map(source => <Button key={source} size="sm" variant="ghost"
              aria-label={`查看引证 ${source}`} onClick={() => showDetails(index, "sources", source)}>{source}</Button>)}</span>
          </div>) : <p>{answer.gaps[0]}</p>}
          {(answer.sources.length > 0 || answer.gaps.length > 0) && <div><Button size="sm" variant="ghost" onClick={() =>
            showDetails(index, answer.sources.length ? "sources" : "tasks")}>查看本轮依据与待核对项</Button></div>}
        </Stack></ConversationMessage>
      </Stack>)}
      {pending?.id === current.id && <><ConversationMessage role="user" author="你"><p>{pending.question}</p></ConversationMessage>
        <ConversationProgress>正在检索资料并整理回答</ConversationProgress></>}
    </ConversationTranscript>
    {failure?.id === current.id && <Banner tone="warning" title={failure.message} />}
    <form onSubmit={ask} className="shrink-0">
      <ShellContentRegion>
        <Stack gap="sm">
          <ConversationComposer aria-label="咨询输入区">
            <InputGroupTextarea aria-label="咨询问题" value={current.draft} rows={3} maxLength={inputLimit}
              disabled={waiting} placeholder="输入咨询问题" onChange={event => update(current.id, item => ({ ...item, draft: event.target.value }))}
              onKeyDown={event => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
                event.preventDefault();
                if (!event.repeat && !pending && current.draft.trim()) event.currentTarget.form?.requestSubmit();
              }} />
            <ConversationComposerActions trailing={<Button type="submit" size="sm" disabled={!!pending || !current.draft.trim()}>发送</Button>} />
          </ConversationComposer>
          {live && <Accordion><AccordionItem value="scope">
            <AccordionTrigger>检索范围</AccordionTrigger>
            <AccordionContent><FieldGroup>
              <Field><FieldLabel htmlFor="consultation-karda-query">知识库检索词</FieldLabel><Input id="consultation-karda-query" maxLength={inputLimit}
                placeholder="留空时用当前问题" value={current.knowledgeQuery} disabled={waiting} onChange={event => update(current.id, item => ({ ...item, knowledgeQuery: event.target.value }))} /></Field>
              <Field><FieldLabel htmlFor="consultation-web-query">公开网页检索词</FieldLabel><Input id="consultation-web-query" maxLength={inputLimit}
                placeholder="仅输入可公开的关键词" value={current.webQuery} disabled={waiting} onChange={event => update(current.id, item => ({ ...item, webQuery: event.target.value }))} /></Field>
            </FieldGroup></AccordionContent>
          </AccordionItem></Accordion>}
        </Stack>
      </ShellContentRegion>
    </form>
  </>;

  const evidenceContent = <Stack gap="md">
    <SegmentedControl ariaLabel="关联信息视图" fill value={tab}
      onChange={value => { setTab(value); setCitation(undefined); }}
      items={[{ value: "sources", label: "关联资料" }, { value: "tasks", label: "相关任务" }]} />
    {!result ? <EmptyState variant="inline" title="本会话暂无关联资料或任务" /> : tab === "sources" ? <>
      <p className="text-body-small text-muted-foreground">第 {turnIndex + 1} 轮 · KARDA {statusText[result.retrieval.knowledge]} · 网页 {statusText[result.retrieval.web]}</p>
      {result.sources.map(source => <div key={`${turnIndex}:${source.id}`} ref={citation === source.id ? focusCitation : undefined} tabIndex={-1}>
        <PanelCard title={`${source.id} · ${source.title}`} action={<StatusBadge tone={citation === source.id ? "info" : "neutral"}>{source.kind === "knowledge" ? "知识库" : "公开网页"}</StatusBadge>}>
          <Stack gap="xs">
            {source.location && <p className="text-body-small text-muted-foreground wrap-anywhere">版本及位置 {source.location}</p>}
            <p className="text-body-small wrap-anywhere whitespace-pre-wrap">{source.excerpt}</p>
            {source.links.map((link, index) => <a key={link} className="text-body-small text-primary-text underline" href={link} target="_blank" rel="noreferrer">打开来源 {index + 1}</a>)}
          </Stack>
        </PanelCard>
      </div>)}
    </> : <PanelCard title={`第 ${turnIndex + 1} 轮待核对`}>
      {result.gaps.length ? <Stack gap="sm">{result.gaps.map((gap, index) => {
        const key = `${turnIndex}:${index}`;
        const done = current.completed.includes(key);
        return <div key={key} className="flex flex-wrap items-start justify-between gap-xs">
          <p className="min-w-0 flex-1 text-body-small wrap-anywhere">{gap}</p>
          <Button size="sm" variant="ghost" aria-pressed={done} onClick={() => update(current.id, item => ({ ...item,
            completed: done ? item.completed.filter(value => value !== key) : [...item.completed, key] }))}>{done ? "已核对" : "标为已核对"}</Button>
        </div>;
      })}</Stack> : <p className="text-body-small text-muted-foreground">本轮没有待核对项。</p>}
    </PanelCard>}
  </Stack>;

  return <div className="flex h-full min-h-0" data-slot="consultation-workspace">
    {desktop && leftOpen && <ShellSidebarFrame mode="expanded" className="border-e border-stroke-subtle bg-sidebar">
      <aside aria-label={projectsLabel} className="flex min-h-0 flex-1 flex-col">
        <ShellPanelToolbar title={projectsLabel} actions={<ShellIconButton icon="sidebar" label="收起左栏"
          onClick={() => { setLeftOpen(false); leftToggle.current?.focus(); }} />} />
        <ScrollArea className="min-h-0 flex-1" scrollbarAppearance="hint">
          <ShellContentRegion>{projectContent}</ShellContentRegion>
        </ScrollArea>
      </aside>
    </ShellSidebarFrame>}
    <section aria-label="会话正文" className="flex min-h-0 min-w-0 flex-1 flex-col">
      <ShellPanelToolbar title="专业咨询" level={1} titleAside={!live && <StatusBadge tone="neutral">示例数据</StatusBadge>}
        lead={<ShellIconButton ref={leftToggle} icon="sidebar" active={desktop && leftOpen}
          label={desktop && leftOpen ? "收起项目和会话" : "展开项目和会话"}
          onClick={() => desktop ? setLeftOpen(value => !value) : setDrawer("left")} />}
        actions={<ShellIconButton ref={rightToggle} icon="sidebar" iconClassName="-scale-x-100" active={desktop && rightOpen}
          label={desktop && rightOpen ? "收起会话关联信息" : "展开会话关联信息"}
          onClick={() => desktop ? setRightOpen(value => !value) : setDrawer("right")} />} />
      {conversationContent}
    </section>
    {desktop && <ShellPanelDock open={rightOpen} aria-label={evidenceLabel}>
      <ShellPanelToolbar title={evidenceLabel} actions={<ShellIconButton icon="x" label="收起右栏"
        onClick={() => { setRightOpen(false); rightToggle.current?.focus(); }} />} />
      <ScrollArea className="min-h-0 flex-1" scrollbarAppearance="hint">
        <ShellContentRegion>{evidenceContent}</ShellContentRegion>
      </ScrollArea>
    </ShellPanelDock>}
    {!desktop && <>
      <Drawer open={drawer === "left"} side="left" title={projectsLabel} onClose={() => setDrawer(null)}>{projectContent}</Drawer>
      <Drawer open={drawer === "right"} title={evidenceLabel} onClose={() => setDrawer(null)}>{evidenceContent}</Drawer>
    </>}
  </div>;
}

function newConversation(project: string, id: string): Conversation {
  return { id, project, title: "新会话", turns: [], draft: "", webQuery: "", knowledgeQuery: "", completed: [] };
}

function consultationError(code: unknown) {
  switch (code) {
    case "scope": return "工作空间已变化，请刷新后继续。";
    case "webAccess": return "当前空间没有公开网页检索权限。";
    case "rate": return "提问过于频繁，请稍后再试。";
    default: return "暂时无法取得有依据的回答，请重试。";
  }
}
