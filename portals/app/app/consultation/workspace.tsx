"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  Banner, Button, Collapsible, CollapsibleContent, CollapsibleTrigger, ConversationComposer,
  ConversationComposerActions, ConversationMessage, ConversationProgress, ConversationTranscript, Drawer, EmptyState,
  Field, FieldGroup, FieldLabel, Icon, Input, InputGroupTextarea, Popover, PopoverContent, PopoverTrigger,
  ScrollArea, SectionHeader, ShellContentRegion, ShellIconButton,
  ShellPanelDock, ShellPanelRow, ShellPanelToolbar, ShellSidebarFrame,
  Stack, StatusBadge, useMediaQuery,
} from "@vxture/design-system";
import { CHAT_SCOPE_HEADER } from "../chat/types";
import { ProductHeaderDetails } from "../framework/product-header-details";
import { useProductSession } from "../session-control";
import type { ConsultationAnswer } from "./contracts";
import { CONSULTATION_MAX_LENGTH, CONSULTATION_PATH } from "./contracts";
import { sampleAnswer, sampleConversations } from "./sample";
import { TurnDetails, type TurnView } from "./turn-details";

type Turn = { question: string; answer: ConsultationAnswer };
type Conversation = { id: string; project: string; title: string; turns: Turn[]; draft: string; webQuery: string; knowledgeQuery: string; completed: string[] };
type Project = { id: string; name: string };
const initialProjects: Project[] = [{ id: "supplier", name: "供应商合同研究" }, { id: "policy", name: "制度发布评估" }];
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
  const [tab, setTab] = useState<TurnView>("sources");
  const [selectedTurn, setSelectedTurn] = useState<number>();
  const [citation, setCitation] = useState<string>();
  const [projectName, setProjectName] = useState<string | null>(null);
  const [sidebarSearch, setSidebarSearch] = useState<string | null>(null);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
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
  const leftClose = useRef<HTMLButtonElement>(null);
  const rightClose = useRef<HTMLButtonElement>(null);
  useEffect(() => () => request.current?.abort(), []);

  const current = conversations.find(item => item.id === selectedId)!;
  const project = projects.find(item => item.id === current.project);
  const searchTerm = sidebarSearch?.trim().toLowerCase() ?? "";
  const visibleProjects = projects.filter(item => item.name.toLowerCase().includes(searchTerm));
  const visibleConversations = conversations.filter(item => item.title.toLowerCase().includes(searchTerm));
  const waiting = pending?.id === current.id;
  const turnIndex = selectedTurn ?? current.turns.length - 1;
  const result = current.turns[turnIndex]?.answer;
  useEffect(() => { if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight; }, [selectedId, current.turns.length, waiting]);
  const focusCitation = useCallback((node: HTMLDivElement | null) => {
    citationCard.current = node;
    if (node && (!desktop || rightOpen)) node.focus();
  }, [desktop, rightOpen]);

  function showDetails(index: number, view: TurnView, source?: string) {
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
    setConversations(items => {
      const index = items.findIndex(item => item.id === id);
      return index > 0 ? [items[index], ...items.slice(0, index), ...items.slice(index + 1)] : items;
    });
    setSelectedId(id);
    setSelectedTurn(undefined);
    setCitation(undefined);
    setTab("sources");
  }

  function selectProject(project: string) {
    if (project === current.project) return;
    const next = conversations.find(item => item.project === project);
    if (next) select(next.id);
    else addConversation(project);
  }

  function addConversation(project: string) {
    const item = newConversation(project, crypto.randomUUID());
    setConversations(items => [item, ...items]);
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
    <Collapsible open={projectsExpanded} onOpenChange={setProjectsExpanded}>
      <div className="flex items-center justify-between gap-xs">
        <h3>
          <CollapsibleTrigger render={<Button type="button" variant="ghost" className="px-xs text-label-lg text-muted-foreground" />}>
            项目<Icon name={projectsExpanded ? "chevron-down" : "chevron-right"} size="xs" aria-hidden="true" />
          </CollapsibleTrigger>
        </h3>
        <div role="group" aria-label="项目操作" className="flex shrink-0 items-center gap-2xs">
          <ShellIconButton icon="chat-circle" label="新建会话" onClick={() => {
            setSidebarSearch(null);
            setProjectName(null);
            addConversation(current.project);
            setDrawer(null);
          }} />
          <ShellIconButton icon="search" label="搜索项目和会话" active={sidebarSearch !== null} onClick={() => {
            setProjectName(null);
            setSidebarSearch(value => value === null ? "" : null);
            setProjectsExpanded(true);
          }} />
          <ShellIconButton icon="plus" label="新建项目" active={projectName !== null} onClick={() => {
            setSidebarSearch(null);
            setProjectName(value => value === null ? "" : null);
            setProjectsExpanded(true);
          }} />
        </div>
      </div>
      {sidebarSearch !== null && <Input type="search" autoFocus aria-label="搜索项目和会话" placeholder="搜索项目和会话"
        value={sidebarSearch} onChange={event => setSidebarSearch(event.target.value)} />}
      <CollapsibleContent>
        {projectName !== null && <form onSubmit={addProject}>
          <Stack gap="xs">
            <Input aria-label="项目名称" autoFocus value={projectName} maxLength={40} onChange={event => setProjectName(event.target.value)} />
            <div className="flex flex-wrap gap-xs">
              <Button size="sm" type="submit" disabled={!projectName.trim()}>创建</Button>
              <Button size="sm" variant="ghost" type="button" onClick={() => setProjectName(null)}>取消</Button>
            </div>
          </Stack>
        </form>}
        {visibleProjects.map(project => {
          const active = project.id === current.project;
          return <ShellPanelRow key={project.id} icon={active ? "folder-open" : "folder"} label={project.name}
            active={active} aria-pressed={active} title={project.name} chevron={false} onClick={() => selectProject(project.id)} />;
        })}
        {!visibleProjects.length && <EmptyState variant="inline" title="没有匹配的项目" />}
      </CollapsibleContent>
    </Collapsible>
    <Stack gap="xs">
      <SectionHeader title={<span className="text-muted-foreground">最近</span>} family="title" size="sm" level={3} divider={false} className="px-xs" />
      <div>
        {visibleConversations.map(item => <ShellPanelRow key={item.id}
          label={item.title} active={item.id === selectedId} aria-pressed={item.id === selectedId} title={item.title} chevron={false}
          onClick={() => { select(item.id); setDrawer(null); }} />)}
        {!visibleConversations.length && <EmptyState variant="inline" title="没有匹配的会话" />}
      </div>
    </Stack>
  </Stack>;

  const conversationContent = <>
    <ConversationTranscript ref={transcript} aria-label="咨询对话记录" className="mx-auto w-full max-w-panel-lg">
      {current.turns.length === 0 && !waiting && <EmptyState icon="sparkles" title="想研究什么问题？" description="提问后，可在关联资料中核对回答引用的材料。" />}
      {current.turns.map(({ question, answer }, index) => <Stack key={index} gap="sm">
        <ConversationMessage role="user" author="你"><p className="wrap-anywhere">{question}</p></ConversationMessage>
        <ConversationMessage role="assistant" author="专业咨询"><Stack gap="sm">
          {answer.paragraphs.length ? answer.paragraphs.map((paragraph, p) => <div key={p} className="wrap-anywhere">
            {paragraph.text} <span className="inline-flex flex-wrap gap-2xs">{paragraph.citations.map(source => <Button key={source} size="sm" variant="secondary"
              aria-label={`查看引证 ${source}`} onClick={() => showDetails(index, "sources", source)}>{source}</Button>)}</span>
          </div>) : <p>{answer.gaps[0]}</p>}
          {(answer.sources.length > 0 || answer.gaps.length > 0) && <div><Button size="sm" variant="ghost" onClick={() =>
            showDetails(index, answer.sources.length ? "sources" : "tasks")}>
            <Icon name={answer.sources.length ? "book-open" : "list-checks"} size="sm" />
            {answer.sources.length ? `${answer.sources.length} 条来源` : "查看待核对项"}
          </Button></div>}
        </Stack></ConversationMessage>
      </Stack>)}
      {pending?.id === current.id && <><ConversationMessage role="user" author="你"><p>{pending.question}</p></ConversationMessage>
        <ConversationProgress>正在检索资料并整理回答</ConversationProgress></>}
    </ConversationTranscript>
    {failure?.id === current.id && <Banner tone="warning" title={failure.message} />}
    <form onSubmit={ask} className="shrink-0">
      <ShellContentRegion className="mx-auto max-w-panel-lg p-md">
        <Stack gap="sm">
          <ConversationComposer aria-label="咨询输入区">
            <InputGroupTextarea aria-label="咨询问题" value={current.draft} rows={2} maxLength={inputLimit}
              disabled={waiting} placeholder="输入你的咨询问题" onChange={event => update(current.id, item => ({ ...item, draft: event.target.value }))}
              onKeyDown={event => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
                event.preventDefault();
                if (!event.repeat && !pending && current.draft.trim()) event.currentTarget.form?.requestSubmit();
              }} />
            <ConversationComposerActions leading={<>
              <Button type="button" variant="ghost" size="icon-default" aria-label="添加附件，尚未接入" aria-disabled="true" title="附件尚未接入">
                <Icon name="plus" size="sm" />
              </Button>
              <Popover>
                <PopoverTrigger render={<Button type="button" variant="ghost" size="default" aria-label="技能：检索范围" />}>
                  <Icon name="sparkles" size="sm" />技能
                </PopoverTrigger>
                <PopoverContent align="start" side="top" width="md">
                  {live ? <FieldGroup>
                    <Field><FieldLabel htmlFor="consultation-karda-query">知识库检索词</FieldLabel><Input id="consultation-karda-query" maxLength={inputLimit}
                      placeholder="留空时用当前问题" value={current.knowledgeQuery} disabled={waiting} onChange={event => update(current.id, item => ({ ...item, knowledgeQuery: event.target.value }))} /></Field>
                    <Field><FieldLabel htmlFor="consultation-web-query">公开网页检索词</FieldLabel><Input id="consultation-web-query" maxLength={inputLimit}
                      placeholder="仅输入可公开的关键词" value={current.webQuery} disabled={waiting} onChange={event => update(current.id, item => ({ ...item, webQuery: event.target.value }))} /></Field>
                  </FieldGroup> : <p className="text-body-small">示例提供 KARDA 知识库和公开网页的样例引证。</p>}
                </PopoverContent>
              </Popover>
            </>} trailing={<>
              <span className="inline-flex items-center gap-2xs text-label-small text-muted-foreground">
                <Icon name="settings" size="sm" />{live ? "自动选型" : "示例回答"}
              </span>
              <Button type="button" variant="ghost" size="icon-default" aria-label="语音输入，尚未接入" aria-disabled="true" title="语音输入尚未接入">
                <Icon name="microphone" size="sm" />
              </Button>
              <Button type="submit" size="icon-default" aria-label="发送" disabled={!!pending || !current.draft.trim()}>
                <Icon name="arrow-up" size="default" />
              </Button>
            </>} />
          </ConversationComposer>
        </Stack>
      </ShellContentRegion>
    </form>
  </>;

  const evidenceContent = <TurnDetails answer={result} view={tab} turnIndex={turnIndex} citation={citation}
    focusCitation={focusCitation} completed={current.completed}
    onViewChange={view => { setTab(view); setCitation(undefined); }}
    onTaskChange={(key, checked) => update(current.id, item => ({ ...item,
      completed: checked ? [...new Set([...item.completed, key])] : item.completed.filter(value => value !== key),
    }))} />;

  return <div className="flex h-full min-h-0" data-slot="consultation-workspace">
    {project && <ProductHeaderDetails labels={[project.name]} />}
    {desktop && leftOpen && <ShellSidebarFrame mode="expanded" className="border-e border-stroke-subtle bg-sidebar">
      <aside aria-label={projectsLabel} className="flex min-h-0 flex-1 flex-col">
        <ShellPanelToolbar variant="workspace"
          title={<SidePanelLabel icon="folder">工作区</SidePanelLabel>}
          actions={<ShellIconButton ref={leftClose} icon="sidebar" label="收起左栏"
          onClick={() => { setLeftOpen(false); requestAnimationFrame(() => leftToggle.current?.focus()); }} />} />
        <ScrollArea className="min-h-0 flex-1" scrollbarAppearance="hint">
          <ShellContentRegion>{projectContent}</ShellContentRegion>
        </ScrollArea>
      </aside>
    </ShellSidebarFrame>}
    <section aria-label="会话正文" className="flex min-h-0 min-w-0 flex-1 flex-col bg-card">
      <ShellPanelToolbar title={current.turns.length ? current.title : "专业咨询"} level={1} variant="workspace"
        titleAside={!live && <StatusBadge tone="neutral">示例数据</StatusBadge>}
        lead={(!desktop || !leftOpen) && <ShellIconButton ref={leftToggle} icon="sidebar" label="展开项目和会话"
          onClick={() => { if (desktop) { setLeftOpen(true); requestAnimationFrame(() => leftClose.current?.focus()); } else setDrawer("left"); }} />}
        actions={(!desktop || !rightOpen) && <ShellIconButton ref={rightToggle} icon="sidebar" iconClassName="-scale-x-100" label="展开会话关联信息"
          onClick={() => { if (desktop) { setRightOpen(true); requestAnimationFrame(() => rightClose.current?.focus()); } else setDrawer("right"); }} />} />
      {conversationContent}
    </section>
    {desktop && <ShellPanelDock open={rightOpen} aria-label={evidenceLabel}>
      <ShellPanelToolbar variant="workspace"
        title={<SidePanelLabel icon="file-text">关联信息</SidePanelLabel>}
        actions={<ShellIconButton ref={rightClose} icon="x" label="收起右栏"
        onClick={() => { setRightOpen(false); requestAnimationFrame(() => rightToggle.current?.focus()); }} />} />
      <ScrollArea className="min-h-0 flex-1" scrollbarAppearance="hint">
        <ShellContentRegion>{evidenceContent}</ShellContentRegion>
      </ScrollArea>
    </ShellPanelDock>}
    {!desktop && <>
      <Drawer open={drawer === "left"} side="left" title={projectsLabel} closeLabel="关闭项目和会话" onClose={() => setDrawer(null)}>{projectContent}</Drawer>
      <Drawer open={drawer === "right"} title={evidenceLabel} closeLabel="关闭会话关联信息" onClose={() => setDrawer(null)}>{evidenceContent}</Drawer>
    </>}
  </div>;
}

function SidePanelLabel({ icon, children }: { icon: "folder" | "file-text"; children: string }) {
  return <span className="flex items-center gap-2xs text-label-lg text-muted-foreground">
    <Icon name={icon} size="sm" className="shrink-0" aria-hidden="true" />
    <span className="truncate">{children}</span>
  </span>;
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
