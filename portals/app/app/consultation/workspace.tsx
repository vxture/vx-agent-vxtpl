"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  Banner, Button, Collapsible, CollapsibleContent, CollapsibleTrigger, ConversationComposer,
  ConversationComposerActions, EmptyState,
  Field, FieldGroup, FieldLabel, Icon, Input, InputGroupTextarea, Popover, PopoverContent, PopoverTrigger,
  SectionHeader, ShellContentRegion, ShellIconButton, ShellPanelRow, Stack, StatusBadge,
} from "@vxture/design-system";
import { CHAT_SCOPE_HEADER } from "../chat/types";
import { ThreePaneWorkspace, useThreePaneWorkspace } from "../framework/page-templates";
import { ProductHeaderDetails } from "../framework/product-header-details";
import { useProductSession } from "../session-control";
import type { ConsultationAnswer } from "./contracts";
import { CONSULTATION_MAX_LENGTH, CONSULTATION_PATH } from "./contracts";
import { sampleAnswer, sampleConversations } from "./sample";
import { TurnDetails, type TurnView } from "./turn-details";
import { ConsultationTranscript, type ConsultationTurn } from "./transcript";

type Conversation = { id: string; project: string; title: string; turns: ConsultationTurn[]; draft: string; webQuery: string; knowledgeQuery: string; completed: string[] };
type Project = { id: string; name: string };
const sampleProjects: Project[] = [{ id: "supplier", name: "供应商合同研究" }, { id: "policy", name: "制度发布评估" }];
const inputLimit = CONSULTATION_MAX_LENGTH;

export function ConsultationWorkspace({ scope, live, showSetupStatus = false }: {
  scope: string | null; live: boolean; showSetupStatus?: boolean;
}) {
  const session = useProductSession();
  const current = session?.shellSnapshot?.scopeKey;
  if (live && session && (!session.authenticated || current !== scope)) {
    return <EmptyState title="会话范围已变化" description="请刷新页面后继续咨询。" />;
  }
  return <ConsultationSession key={scope} scope={scope} live={live} showSetupStatus={showSetupStatus} />;
}

function ConsultationSession({ scope, live, showSetupStatus }: {
  scope: string | null; live: boolean; showSetupStatus: boolean;
}) {
  const [projects, setProjects] = useState<Project[]>(() => live ? [{ id: "default", name: "我的咨询" }] : sampleProjects);
  const [conversations, setConversations] = useState<Conversation[]>(() => live ? [newConversation("default", "initial")] : sampleConversations.map(item => ({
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
  const panels = useThreePaneWorkspace();
  const { setPanelOpen } = panels;
  const evidenceVisible = panels.desktop ? panels.docked.right : panels.drawer === "right";
  const request = useRef<AbortController | null>(null);
  const citationCard = useRef<HTMLDivElement | null>(null);
  useEffect(() => () => {
    const active = request.current;
    request.current = null;
    active?.abort();
  }, []);

  const current = conversations.find(item => item.id === selectedId)!;
  const project = projects.find(item => item.id === current.project);
  const searchTerm = sidebarSearch?.trim().toLowerCase() ?? "";
  const visibleProjects = projects.filter(item => item.name.toLowerCase().includes(searchTerm));
  const visibleConversations = conversations.filter(item => item.title.toLowerCase().includes(searchTerm));
  const waiting = pending?.id === current.id;
  const turnIndex = selectedTurn ?? current.turns.length - 1;
  const result = current.turns[turnIndex]?.answer;
  const focusCitation = useCallback((node: HTMLDivElement | null) => {
    citationCard.current = node;
    if (node && evidenceVisible) requestAnimationFrame(() => {
      if (citationCard.current === node) node.focus();
    });
  }, [evidenceVisible]);

  const showDetails = useCallback((index: number, view: TurnView, source?: string) => {
    if (source && citation === source && turnIndex === index && evidenceVisible) citationCard.current?.focus();
    setSelectedTurn(index);
    setTab(view);
    setCitation(source);
    setPanelOpen("right", true);
  }, [citation, evidenceVisible, setPanelOpen, turnIndex]);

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
    panels.dismissDrawer("left");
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
      if (request.current === controller) {
        request.current = null;
        setPending(undefined);
      }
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
          onClick={() => select(item.id)} />)}
        {!visibleConversations.length && <EmptyState variant="inline" title="没有匹配的会话" />}
      </div>
    </Stack>
  </Stack>;

  const conversationContent = <>
    <ConsultationTranscript conversationId={selectedId} turns={current.turns}
      pendingQuestion={waiting ? pending.question : undefined} onDetails={showDetails} />
    {failure?.id === current.id && <Banner tone="warning" title={failure.message} />}
    <form onSubmit={ask} className="shrink-0">
      <ShellContentRegion className="mx-auto max-w-panel-lg p-md">
        <Stack gap="sm">
          <ConversationComposer aria-label="咨询输入区">
            {live && <p className="px-sm text-body-small text-muted-foreground">咨询记录仅保留在当前页面。</p>}
            {showSetupStatus && <p className="px-sm text-body-small text-muted-foreground">实时咨询尚未配置，当前使用示例资料。</p>}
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
              {waiting && <Button type="button" variant="ghost" size="sm" onClick={() => request.current?.abort()}>停止</Button>}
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

  return <>
    {project && <ProductHeaderDetails labels={[project.name]} />}
    <ThreePaneWorkspace panels={panels}
      left={{
        title: "工作区", icon: "folder", label: "项目和会话", expandLabel: "展开项目和会话",
        collapseLabel: "收起左栏", closeLabel: "关闭项目和会话", content: projectContent,
      }}
      main={{
        title: current.turns.length ? current.title : "专业咨询", label: "会话正文",
        titleAside: !live && <StatusBadge tone="neutral">示例数据</StatusBadge>, content: conversationContent,
      }}
      right={{
        title: "关联信息", icon: "file-text", label: "会话关联信息", expandLabel: "展开会话关联信息",
        collapseLabel: "收起右栏", closeLabel: "关闭会话关联信息", content: evidenceContent,
      }} />
  </>;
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
