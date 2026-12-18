"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AiPanel, EN_AI_LABELS, type AiPanelLabels } from "@vxturestudio/ai-framework/react";
import "@vxturestudio/ai-framework/styles/panel.css";
import { terminal, type AiExecutionOptions } from "@vxturestudio/ai-framework/contracts";
import type { AiSession } from "@vxturestudio/ai-framework/controller";
import { Banner, Button, EmptyState, SectionHeader, Stack, StatusBadge } from "../ds";
import { ASSISTANT_ATTACHMENT_BYTES, ASSISTANT_ATTACHMENT_COUNT } from "./assistant-attachment-policy";
import { createDurableAssistantTransport, type DurableAssistantTransport } from "./durable-assistant-client";
import type { ChatContext } from "./client";

const labels: AiPanelLabels = {
  ...EN_AI_LABELS, title: "小影对话", history: "对话历史", historySearch: "搜索对话", historyEmpty: "暂无对话",
  historyUnavailable: "暂时无法读取对话历史", loading: "正在读取", newConversation: "新对话",
  context: "对话范围", noContext: "当前工作空间", greeting: "想先处理哪件事？", greetingHint: "说明你的目标，小影会和你一起梳理。",
  input: "给小影发消息", send: "发送", submitUnknown: "发送结果待确认，请查询原请求。",
  submitFailed: "消息未提交，草稿已保留。", denied: "当前工作空间无法使用助手",
  revalidating: "正在核验工作空间", recover: "查询原请求", disconnected: "连接已中断，可查询原任务。",
  recoveryRequired: "结果待确认，查询原任务以恢复进展。", modelCompleted: "已收到模型回复，正在完成任务。",
  approve: "确认执行", reject: "拒绝执行", expired: "确认已过期，可取消后重新发起。",
  confirmation: "确认发送", confirming: "正在提交确认", cancel: "取消任务", cancelling: "正在取消",
  artifact: "成果", newMessages: "查看最新消息", sample: "本地样例", moreHistory: "加载更多",
  unsent: "请先处理当前任务。", moreActions: "更多操作",
  roles: { user: "你", assistant: "小影", tool: "执行结果", system: "任务记录" },
  statuses: {
    queued: "待执行", running: "执行中", "awaiting-confirmation": "待确认", cancelling: "取消中",
    succeeded: "已完成", partial: "部分完成", failed: "未完成", cancelled: "已取消", "outcome-unknown": "结果待确认",
  },
};

export function useDurableAssistant(
  context: ChatContext | null | undefined, blocked: boolean, enabled: boolean,
  onAccessFailure?: (error: unknown, scopeKey: string) => boolean,
) {
  const [loaded, setLoaded] = useState<{ scopeKey: string; session: AiSession; transport: DurableAssistantTransport }>();
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const onFailure = useRef(onAccessFailure);
  onFailure.current = onAccessFailure;
  const scopeKey = context?.scopeKey;
  const active = Boolean(scopeKey && context?.durableAssistant && !blocked && enabled);
  useEffect(() => {
    if (!active || !scopeKey) return;
    setFailed(false);
    const abort = new AbortController();
    const transport = createDurableAssistantTransport(scopeKey, (error, key) => onFailure.current?.(error, key) ?? false);
    let session: AiSession | undefined;
    void transport.open(abort.signal).then(next => {
      if (abort.signal.aborted) { next.dispose(); return; }
      session = next;
      setLoaded({ scopeKey, session: next, transport });
      void next.initialize();
    }).catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => {
      abort.abort();
      session?.dispose();
      setLoaded(current => current?.session === session ? undefined : current);
    };
  }, [active, scopeKey, revision]);
  return {
    loaded: active && loaded?.scopeKey === scopeKey ? loaded : undefined,
    failed, retry: () => setRevision(value => value + 1),
  };
}

export function DurableAssistantPanel({ session, transport, context, actions }: {
  session: AiSession; transport: DurableAssistantTransport; context: ChatContext; actions: ReactNode;
}) {
  const data = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  const view = useSyncExternalStore(session.controller.subscribe, session.controller.getSnapshot, session.controller.getSnapshot);
  const [options, setOptions] = useState<AiExecutionOptions>({ confirmationMode: "ask_always", skillIds: [] });
  const [now, setNow] = useState(Date.now);
  const [resuming, setResuming] = useState(false);
  const run = view.run?.snapshot;
  const confirmationExpiry = run?.confirmation?.state === "pending" ? run.confirmation.expiresAt : null;
  useEffect(() => {
    if (confirmationExpiry === null) return;
    setNow(Date.now());
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, confirmationExpiry - Date.now()) + 20);
    return () => clearTimeout(timer);
  }, [confirmationExpiry]);
  useEffect(() => {
    if (data.busy || !run || terminal(run.status) || !["queued", "running", "cancelling"].includes(run.status)) return;
    const timer = setInterval(() => void session.recover(), 3000);
    return () => clearInterval(timer);
  }, [data.busy, run?.runId, run?.status, session]);

  const executeManually = async () => {
    if (!run || resuming) return;
    setResuming(true);
    try {
      await transport.execute(run.runId, AbortSignal.timeout(220000));
    } catch {
      session.disconnect();
    } finally {
      await session.recover();
      setResuming(false);
    }
  };
  if (data.status === "loading") return <div className="p-lg"><Banner title="正在读取协作记录" /></div>;
  if (data.status === "unavailable") return <div className="p-lg"><Banner tone="warning" title="暂时无法恢复本次协作" /></div>;

  const offered = context.skills.filter(skill => skill.allowed);
  const skillIds = options.skillIds.filter(id => offered.some(skill => skill.code === id));
  const attachmentSelected = Boolean(view.draft.attachments?.length);
  const canResume = run?.status === "queued" || run?.status === "cancelling" ||
    run?.status === "running" && Boolean(run.confirmation && run.confirmation.state !== "pending");
  const cancel = run?.status === "queued" || run?.status === "awaiting-confirmation" ? session.cancel : undefined;
  return <AiPanel controller={session.controller} labels={labels} agentName="小影" contextLabel="当前工作空间"
    headerActions={actions} sample={context.atlasSource === "mock"} now={now} busy={data.busy || resuming}
    preserveDrafts createIntent={() => crypto.randomUUID()}
    headerStatus={data.error === "storage" ? <StatusBadge tone="danger">草稿无法保存</StatusBadge> : undefined}
    execution={{
      value: { confirmationMode: options.confirmationMode, skillIds },
      modes: [
        { value: "ask_always", label: "逐项确认", description: "执行前确认每次请求。" },
        { value: "ask_high_risk", label: "对话直发", description: "普通对话直发，运行技能仍需确认。" },
      ],
      skills: offered.map(skill => ({ id: skill.code, label: skill.label, description: "", disabled: attachmentSelected })),
      labels: { mode: "确认模式", skills: "技能", search: "搜索技能", empty: "暂无可用技能", clear: "清除选择" },
      onChange: next => setOptions({ ...next, skillIds: next.skillIds.slice(-1) }),
    }}
    attachments={skillIds.length ? undefined : {
      accept: ".txt,.md", maxFiles: ASSISTANT_ATTACHMENT_COUNT, maxBytes: ASSISTANT_ATTACHMENT_BYTES,
      labels: { upload: "上传附件", uploading: "正在上传", remove: "从草稿移除", failed: "附件上传失败",
        limit: "最多上传 2 个文件，每个不超过 4 KB。", hint: "上传 UTF-8 文本或 Markdown" },
      upload: transport.upload,
    }}
    voicePlaceholder={{ label: "语音输入，规划中", hint: "语音输入，规划中" }}
    composerTools={canResume ? <Button size="sm" variant="outline" onClick={() => void executeManually()} disabled={data.busy || resuming}>
      执行待处理任务
    </Button> : undefined}
    onSubmit={session.submit} onConfirm={session.confirm} onCancel={cancel} onRecover={() => void session.recover()}
    onHistory={() => void session.history()} onSelectConversation={id => void session.select(id)}
    onNewConversation={() => void session.select(null)} />;
}

export function DurableAssistantCanvas({ session }: { session: AiSession }) {
  const view = useSyncExternalStore(session.controller.subscribe, session.controller.getSnapshot, session.controller.getSnapshot);
  const run = view.run?.snapshot;
  if (!run) return <EmptyState variant="inline" icon="clipboard" title="等待协作任务" description="从对话开始，在这里查看进展与成果。" />;
  const question = run.messages.findLast(message => message.role === "user");
  const answer = run.messages.findLast(message => message.role === "assistant");
  const records = run.messages.filter(message => message.role === "system");
  return <Stack gap="lg">
    <SectionHeader title="当前协作" icon="list-checks" divider={false}
      action={<StatusBadge tone={run.status === "succeeded" ? "success" : run.status === "failed" ? "danger" : "neutral"}>
        {labels.statuses[run.status]}
      </StatusBadge>} />
    {question?.text && <p className="whitespace-pre-wrap break-words text-body">{question.text}</p>}
    {question?.attachments?.map(file => <p key={file.id} className="break-all text-body-small text-muted-foreground">{file.name}</p>)}
    {run.status === "succeeded" && answer && <>
      <SectionHeader title="协作成果" icon="clipboard" divider={false} />
      <p className="whitespace-pre-wrap break-words text-body">{answer.text}</p>
    </>}
    {records.map(record => <p key={record.id} className="whitespace-pre-wrap break-all text-body-small text-muted-foreground">{record.text}</p>)}
  </Stack>;
}
