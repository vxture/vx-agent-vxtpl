/**
 * Workforce display for registered platform acceptance samples.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Page
 * @author AI-Generated
 * @date 2026-11-26
 */

"use client";

import { operationsPaths } from "../../catalog";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Banner, Button, Card, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader,
  DialogTitle, Collapsible, CollapsibleContent, CollapsibleTrigger, Icon, NativeSelect,
  SectionHeader, StatusBadge, ViewHeader,
} from "@vxture/design-system";
import { ButtonLink } from "../../../ds";
import { productGateHref, productRoutes } from "../../../framework/product-experience";
import { PROBES, type Check, type PlatformReport, type Probe, type ProbeReceipt } from "../../../platform-demo/types";
import "../../../styles/operations-acceptance.css";

const checkGroups = [
  { code: "C1", title: "身份与会话", icon: "shield-check" },
  { code: "C2", title: "准入与权益", icon: "list-checks" },
  { code: "C3", title: "开通事件", icon: "clipboard" },
  { code: "Atlas", title: "模型与路由", icon: "cpu" },
  { code: "Runos", title: "能力授权", icon: "plugs-connected" },
] as const;

const rows: { id: keyof PlatformReport["checks"]; name: string; group: string }[] = [
  { id: "issuer", name: "Accounts 签发服务", group: "C1" },
  { id: "session", name: "当前会话与工作空间", group: "C1" },
  { id: "exchange", name: "用户身份换票", group: "C1" },
  { id: "access", name: "当前主体准入", group: "C2" },
  { id: "roster", name: "授权成员名单", group: "C2" },
  { id: "entitlements", name: "订阅权益", group: "C2" },
  { id: "provisioning", name: "开通事件落库", group: "C3" },
  { id: "provisioningAck", name: "当前开通版本的 ACK 记录", group: "C3" },
  { id: "atlas", name: "Atlas 模型端点授权", group: "Atlas" },
  { id: "atlasModels", name: "Atlas 模型目录", group: "Atlas" },
  { id: "runos", name: "Runos 只读能力可见性", group: "Runos" },
];

const actions: { probe: Probe; name: string; detail: string }[] = [
  { probe: "c3-replay", name: "计量入账与回放", detail: "同一 UTC 日最多计入 1 个单位，重复请求返回原回执。" },
  { probe: "atlas-inference", name: "Atlas · 按路由调用", detail: "从产品授权目录选取对话路由，按 endpointCode 提交样本。" },
  { probe: "atlas-model-inference", name: "Atlas · 按模型调用", detail: "从当前调用方的授权模型中选择，按 modelCode 提交同一份样本。" },
  { probe: "runos-invoke", name: "Runos 实际调用", detail: "将固定 HTML 样本转换为 Markdown，校验转换内容和结果回报后显示调用回执。" },
];

const manualChecks = [
  { group: "C1", title: "跨产品退出", detail: "在租户产品页验证 Accounts 跨产品退出。返回此页重新核验，确认已退出的验收会话无法执行样本。" },
  { group: "C2", title: "准入与订阅权益", detail: "分别使用有席位和无席位的账号核验准入，并用相应订阅状态核对开通、续订和权益读取失败。" },
  { group: "C3", title: "开通与对账", detail: "核对平台投递及 ACK，验证重复投递和漏投后的对账补齐。" },
  { group: "C3", title: "计量与权益", detail: "核对真实入账、回放与额度更新，并保留平台事件 ID。" },
];

const stages = { dev: "开发", beta: "验收", production: "生产" };
const states = {
  verified: { tone: "success", label: "已核验" },
  waiting: { tone: "neutral", label: "待验证" },
  blocked: { tone: "warning", label: "未准入" },
  unavailable: { tone: "danger", label: "暂不可用" },
} as const;

type AcceptanceReport = PlatformReport & { executionAllowed: boolean };

type ProbeOutcome = { receipt?: ProbeReceipt; error?: string };
type ProbeOutcomes = Partial<Record<Probe, ProbeOutcome>>;

function CheckBadge({ state }: { state: Check["state"] }) {
  return <StatusBadge tone={states[state].tone} dot>{states[state].label}</StatusBadge>;
}

async function readResponse<T>(response: Response): Promise<T> {
  const body = await response.json();
  if (!response.ok) throw new Error(body?.detail ?? "当前无法完成核验");
  return body as T;
}

export function AcceptanceSamplePanel() {
  const [report, setReport] = useState<AcceptanceReport | null>(null);
  const [busy, setBusy] = useState<"report" | Probe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outcomes, setOutcomes] = useState<ProbeOutcomes>({});
  const [confirmation, setConfirmation] = useState<{ probe: Probe; scopeKey: string; modelCode: string } | null>(null);
  const [modelCode, setModelCode] = useState("");
  const pending = useRef(false);
  const activeRead = useRef<AbortController | null>(null);
  const lastScope = useRef<string | null | undefined>(null);
  const count = rows.filter(({ id }) => report?.checks[id]?.state === "verified").length;

  const refresh = useCallback(async () => {
    if (pending.current) return;
    pending.current = true;
    const controller = new AbortController();
    activeRead.current = controller;
    setBusy("report");
    setReport(null);
    setError(null);
    try {
      const response = await fetch("/api/operations/integration/sample", {
        cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(40_000)]),
      });
      const current = await readResponse<AcceptanceReport>(response);
      controller.signal.throwIfAborted();
      const sameScope = !!current.scopeKey && current.scopeKey === lastScope.current;
      lastScope.current = current.scopeKey;
      if (!sameScope) {
        setModelCode("");
      } else {
        setModelCode((selected) => current.atlasModelChoices?.some(({ code }) => code === selected) ? selected : "");
      }
      setOutcomes((previous) => {
        const next: ProbeOutcomes = sameScope ? { ...previous } : {};
        for (const probe of PROBES) {
          const receipt = current.receipts?.[probe];
          if (receipt) next[probe] = { receipt };
        }
        return next;
      });
      setReport(current);
    } catch (failure) {
      if (controller.signal.aborted) return;
      lastScope.current = null;
      setOutcomes({});
      setModelCode("");
      setError(failure instanceof Error ? failure.message : "当前无法完成核验");
    } finally {
      if (activeRead.current === controller) {
        activeRead.current = null;
        pending.current = false;
        setBusy(null);
      }
    }
  }, []);

  useEffect(() => {
    void refresh();
    return () => {
      if (activeRead.current) {
        activeRead.current.abort();
        activeRead.current = null;
        pending.current = false;
      }
    };
  }, [refresh]);

  function recordOutcome(probe: Probe, result: ProbeReceipt) {
    setOutcomes((previous) => ({
      ...previous,
      [probe]: result.ok
        ? { receipt: result }
        : { receipt: previous[probe]?.receipt, error: result.detail },
    }));
  }

  async function run(probe: Probe) {
    if (pending.current || !report?.executionAllowed || !report.actions[probe] || !report.scopeKey) return;
    if (probe === "atlas-model-inference" && !modelCode) return;
    setConfirmation(null);
    pending.current = true;
    setBusy(probe);
    try {
      const response = await fetch("/api/operations/integration/sample", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          confirmed: true, probe, scopeKey: report.scopeKey,
          ...(probe === "atlas-model-inference" ? { modelCode } : {}),
        }),
      });
      const body = await response.json() as ProbeReceipt;
      if ([401, 403].includes(response.status) || body.code === "WORKSPACE_CHANGED") {
        lastScope.current = null;
        setReport(null);
        setOutcomes({});
        setModelCode("");
        setError(body.detail);
        return;
      }
      if (body.code === "ATLAS_MODEL_UNAVAILABLE") setModelCode("");
      recordOutcome(probe, { ...body, ok: response.ok && body.ok === true });
    } catch {
      recordOutcome(probe, { ok: false, detail: "未收到可确认的回执" });
    } finally {
      pending.current = false;
      setBusy(null);
    }
  }

  return (
      <div className="platform-demo" lang="zh-CN">
        <ViewHeader
          title="登记工作区验收"
          icon="plugs-connected"
          description="核验登记工作区的身份、准入、开通、计量和能力调用。"
          action={<>
            <ButtonLink href={operationsPaths.integration} variant="ghost" size="sm">返回平台接入</ButtonLink>
            <Button variant="outline" onClick={refresh} disabled={busy !== null}>{busy === "report" ? "正在核验…" : "重新核验"}</Button>
          </>}
        />

        <section className="platform-demo__section" aria-labelledby="platform-checks">
          <SectionHeader
            icon="list-checks"
            title={<span id="platform-checks">接入预检</span>}
            description={report ? undefined : "核验后显示当前工作空间的逐项结果。"}
          />
          {report && <p className="platform-demo__detail" role="status">{`${stages[report.stage]}环境 · ${count}/${rows.length} 项已核验 · ${new Date(report.checkedAt).toLocaleTimeString()}`}</p>}
          {error && <Banner tone="danger" title="接入预检暂不可用" description={error} />}
          {report && !report.scopeKey && <Banner tone="info" title="未绑定登记的验收会话"
            description="请在同一浏览器另开标签，使用登记的验收账号登录产品并选择指定工作区，再回到运营页重新核验。"
            action={<Button nativeButton={false} render={<a href={productGateHref(productRoutes.home)} target="_blank" rel="noopener noreferrer" />} variant="outline" size="sm">打开产品登录</Button>} />}
          <div className="platform-demo__checks">
            {checkGroups.map(({ code, title, icon }) => {
              const checks = rows.filter(({ group }) => group === code);
              const verified = checks.filter(({ id }) => report?.checks[id]?.state === "verified").length;
              return (
                <Card className="platform-demo__card platform-demo__check-card" key={code}>
                  <header className="platform-demo__check-heading">
                    <Icon name={icon} size="md" aria-hidden="true" />
                    <div className="platform-demo__group-title"><h3>{code}</h3><p>{title}</p></div>
                    <span className="platform-demo__detail">{report ? `${verified}/${checks.length} 已核验` : `${checks.length} 项`}</span>
                  </header>
                  <ul className="platform-demo__check-list">
                    {checks.map(({ id, name }) => {
                      const result = report?.checks[id];
                      return (
                        <li className="platform-demo__check" key={id}>
                          <strong>{name}</strong>
                          <CheckBadge state={result?.state ?? "waiting"} />
                          <p className="platform-demo__detail">{result?.detail ?? "等待核验"}</p>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="platform-demo__section" id="platform-actions" aria-labelledby="platform-actions-title">
          <SectionHeader
            icon="terminal"
            title={<span id="platform-actions-title">真实调用</span>}
            description="使用登记的验收账号与工作空间。Atlas 两种调用与 Runos 各有独立的 UTC 日限。"
          />
          {report?.scopeKey && !report.executionAllowed && <Banner tone="info" title="当前运营账号仅可查看验收结果" />}
          <ul className="platform-demo__actions">
            {actions.map(({ probe, name, detail }) => {
              const outcome = outcomes[probe];
              const receipt = outcome?.receipt;
              const directModel = probe === "atlas-model-inference";
              return (
                <li className="platform-demo__action" key={probe} id={`probe-${probe}`}>
                  <Card className="platform-demo__card platform-demo__action-card">
                    <header className="platform-demo__action-title">
                      <SectionHeader title={name} level={3} divider={false} />
                      <span role="status"><CheckBadge state={receipt ? "verified" : outcome?.error ? "unavailable" : "waiting"} /></span>
                    </header>
                    <div className="platform-demo__action-content">
                      <p className="platform-demo__detail">{detail}</p>
                      <p className="platform-demo__detail">
                        {report?.actionDetails?.[probe] ?? "等待读取预检结果"}
                      </p>
                      {directModel && !!report?.atlasModelChoices?.length && (
                        <NativeSelect
                          aria-label="Atlas 直调模型"
                          value={modelCode}
                          onChange={(event) => setModelCode(event.target.value)}
                          disabled={busy !== null || !report.executionAllowed || !report.actions[probe]}
                          className="platform-demo__model-select"
                        >
                          <option value="">选择模型</option>
                          {report.atlasModelChoices.map(({ code, name, provider }) => (
                            <option key={code} value={code}>{name || code} · {provider} · {code}</option>
                          ))}
                        </NativeSelect>
                      )}
                      <div role="status">
                        {receipt && (
                          <div className="platform-demo__receipt-detail">
                            <h4>调用回执</h4>
                            <p>{receipt.detail}{receipt.receipt && <> · 回执 <code>{receipt.receipt}</code></>}</p>
                            {receipt.evidence?.provider === "atlas" && (
                              <p>
                                {receipt.evidence.endpointCode
                                  ? <>路由 <code>{receipt.evidence.endpointCode}</code></>
                                  : <>请求模型 <code>{receipt.evidence.requestedModelCode}</code></>}
                                {" · 实际模型 "}<code>{receipt.evidence.modelCode}</code>
                                {" · 任务 "}<code>{receipt.evidence.taskId}</code>
                              </p>
                            )}
                            {receipt.responseText && <p>{receipt.responseText}</p>}
                            {receipt.evidence?.provider === "runos" && (
                              <p>能力 {receipt.evidence.capabilityId} · 结果回报已确认 · 任务 <code>{receipt.evidence.taskId}</code></p>
                            )}
                          </div>
                        )}
                      </div>
                      {outcome?.error && <p role="alert">{outcome.error}</p>}
                    </div>
                    <footer className="platform-demo__action-button">
                      <Button variant="outline" onClick={() => report?.scopeKey && setConfirmation({ probe, scopeKey: report.scopeKey, modelCode })} disabled={busy !== null || !report?.executionAllowed || !report.actions[probe] || (directModel && !modelCode)}>
                        {busy === probe ? "正在调用…" : "执行验证"}
                      </Button>
                    </footer>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>

        <Dialog open={confirmation !== null} onOpenChange={open => { if (!open) setConfirmation(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>确认执行验收</DialogTitle>
              <DialogDescription>
                {actions.find(action => action.probe === confirmation?.probe)?.name}
                {confirmation?.probe === "atlas-model-inference" ? " · " + confirmation.modelCode : ""}
                。本次调用会使用登记工作区的资源，可能产生用量记录。
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmation(null)}>取消</Button>
              <Button disabled={!confirmation || confirmation.scopeKey !== report?.scopeKey || confirmation.modelCode !== modelCode || busy !== null}
                onClick={() => { if (confirmation) void run(confirmation.probe); }}>确认执行</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Collapsible>
          <CollapsibleTrigger render={<Button type="button" size="sm" variant="outline" />}>
            查看跨系统联调清单
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="platform-demo__manual">
              {manualChecks.map(({ group, title, detail }) => (
                <li key={title}>
                  <span className="platform-demo__manual-code">{group}</span>
                  <div><h3>{title}</h3><p>{detail}</p></div>
                </li>
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      </div>
  );
}
