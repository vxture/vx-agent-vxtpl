"use client";

import { useEffect, useState } from "react";
import { Spinner } from "@vxture/design-system";
import { ConfigurationError } from "@vxturestudio/app-framework/contracts";
import { createConfigurationEditor, type ConfigurationDocument, type ConfigurationEditor, type ConfigurationHistoryItem, type EditorConfigurationCommand, type WorkflowContext } from "@vxturestudio/app-framework/pages";
import { ConfigurationWorkspace } from "@vxturestudio/app-framework/pages/react";
import { launcherConfigurationPath, launcherTarget } from "./launcher-settings";

function createLauncherEditor(context: WorkflowContext) {
  const storageKey = `vxtpl:launcher:${context.scopeKey}:${context.generation}`;
  const historyQuery = new URLSearchParams({ ...launcherTarget, view: "history" });
  const request = async <T,>(signal: AbortSignal, suffix = "", body?: object): Promise<T> => {
    const headers = new Headers({ "x-vxtpl-configuration-context": context.scopeKey });
    if (body) headers.set("content-type", "application/json");
    const response = await fetch(launcherConfigurationPath + suffix, {
      method: body ? "POST" : "GET", headers, cache: "no-store", signal,
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json();
    if (!response.ok) throw new ConfigurationError(data.code ?? "unavailable");
    return data;
  };
  const commandBody = (action: string, { target, ...command }: EditorConfigurationCommand) => ({ action, ...target, ...command });
  return createConfigurationEditor({
    context, requestId: () => crypto.randomUUID(),
    store: {
      read() {
        const saved = sessionStorage.getItem(storageKey);
        return saved ? JSON.parse(saved) : { draft: null, pending: null };
      },
      write(_context, value) {
        if (value.draft || value.pending) sessionStorage.setItem(storageKey, JSON.stringify(value));
        else sessionStorage.removeItem(storageKey);
      },
    },
    adapter: {
      read: signal => request<ConfigurationDocument>(signal),
      history: async signal => (await request<{ items: ConfigurationHistoryItem[] }>(signal, `?${historyQuery}`)).items,
      preview: (command, signal) => request(signal, "", commandBody("preview", command)),
      apply: (command, previewToken, signal) => request(signal, "", { ...commandBody("apply", command), previewToken }),
      reconcile: (command, signal) => request(signal, "", commandBody("reconcile", command)),
    },
  });
}

export function LauncherEditor({ context }: { context: WorkflowContext }) {
  const { scopeKey, generation } = context;
  const [editor, setEditor] = useState<ConfigurationEditor>();
  const [history, setHistory] = useState(false);
  useEffect(() => {
    const next = createLauncherEditor({ plane: "workforce", scopeKey, generation });
    setEditor(next);
    return () => next.dispose();
  }, [scopeKey, generation]);
  if (!editor) return <Spinner aria-label="读取启动器配置" />;
  return <ConfigurationWorkspace editor={editor} title="板块推荐" group="launcher" description="按板块设置启动器中的 HotFire 推荐等级。"
    history={history} onHistory={() => setHistory(true)} onEditor={() => setHistory(false)} />;
}
