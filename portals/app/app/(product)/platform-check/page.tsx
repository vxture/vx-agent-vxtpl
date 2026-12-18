/**
 * Product workspace display for live platform acceptance evidence.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Page
 * @author AI-Generated
 * @date 2026-11-26
 */

"use client";

import { useRef, useState } from "react";
import { Button, Card, Icon, NativeSelect, SectionHeader, StatusBadge, ViewHeader } from "../../ds";
import { ProductContent } from "../../framework/product-content";
import { productGateHref } from "../../framework/product-experience";
import { DAILY_PROBES, type Check, type PlatformReport, type Probe, type ProbeReceipt } from "../../platform-demo/types";
import "./platform-check.css";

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
  { group: "C1", title: "跨产品退出", detail: "保持本页打开，从同一 Accounts 会话的另一产品退出，确认本页收到事件并返回门禁。" },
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

export default function PlatformCheckPage() {
  const [report, setReport] = useState<PlatformReport | null>(null);
  const [busy, setBusy] = useState<"report" | Probe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outcomes, setOutcomes] = useState<ProbeOutcomes>({});
  const [modelCode, setModelCode] = useState("");
  const pending = useRef(false);
  const count = rows.filter(({ id }) => report?.checks[id]?.state === "verified").length;
  const issueCount = rows.filter(({ id }) => report && report.checks[id].state !== "verified").length;

  async function refresh() {
    if (pending.current) return;
    pending.current = true;
    setBusy("report");
    setReport(null);
    const previousScope = report?.scopeKey;
    setError(null);
    try {
      const response = await fetch("/api/platform-check", { cache: "no-store", signal: AbortSignal.timeout(40_000) });
      const current = await readResponse<PlatformReport>(response);
      const sameScope = !!current.scopeKey && current.scopeKey === previousScope;
      if (!sameScope) {
        setModelCode("");
      } else {
        setModelCode((selected) => current.atlasModelChoices?.some(({ code }) => code === selected) ? selected : "");
      }
      setOutcomes((previous) => {
        const next: ProbeOutcomes = sameScope ? { ...previous } : {};
        for (const probe of DAILY_PROBES) {
          const receipt = current.receipts?.[probe];
          if (receipt) next[probe] = { receipt };
        }
        return next;
      });
      setReport(current);
    } catch (failure) {
      setOutcomes({});
      setModelCode("");
      setError(failure instanceof Error ? failure.message : "当前无法完成核验");
    } finally {
      pending.current = false;
      setBusy(null);
    }
  }

  function recordOutcome(probe: Probe, result: ProbeReceipt) {
    setOutcomes((previous) => ({
      ...previous,
      [probe]: result.ok
        ? { receipt: result }
        : { receipt: previous[probe]?.receipt, error: result.detail },
    }));
  }

  async function run(probe: Probe) {
    if (pending.current || !report?.actions[probe] || !report.scopeKey) return;
    if (probe === "atlas-model-inference" && !modelCode) return;
    pending.current = true;
    setBusy(probe);
    try {
      const response = await fetch("/api/platform-check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          probe, scopeKey: report.scopeKey,
          ...(probe === "atlas-model-inference" ? { modelCode } : {}),
        }),
      });
      const body = await response.json() as ProbeReceipt;
      if (response.status === 401 || body.code === "WORKSPACE_CHANGED") {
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
    <ProductContent>
      <div className="platform-demo" lang="zh-CN">
        <ViewHeader
          title="平台接入演示"
          description="先检查接入条件，再逐项验证真实调用，最后完成跨产品联调。"
        />

        <ol className="platform-demo__steps" aria-label="验证流程">
          <li><a href="#platform-checks"><span>01</span><strong>接入预检</strong><small>10 项只读检查</small></a></li>
          <li><a href="#platform-actions"><span>02</span><strong>真实调用</strong><small>逐项执行，保留回执</small></a></li>
          <li><a href="#platform-logout"><span>03</span><strong>人工联调</strong><small>跨产品与平台侧核对</small></a></li>
        </ol>

        <section className="platform-demo__section" aria-labelledby="platform-checks">
          <SectionHeader
            icon="list-checks"
            title={<span id="platform-checks">1. 接入预检</span>}
            description="一次检查全部 10 项，按身份、准入和服务依赖核验；不发起推理、计量入账或能力执行。修复问题后重新预检。"
            action={<Button onClick={refresh} disabled={busy !== null}>{busy === "report" ? "正在预检…" : report ? "重新预检全部" : "开始全部预检"}</Button>}
          />
          <div className="platform-demo__summary" role="status" aria-live="polite">
            <strong>{busy === "report" ? "正在读取当前工作空间的接入状态" : report ? `${count} 项通过 · ${issueCount} 项待处理` : "尚未开始预检"}</strong>
            <span>{busy === "report" ? "依赖检查可能需要片刻，完成后统一显示逐项结果。" : report ? "逐项查看下方原因；真实调用仍需单独执行。" : "点击“开始全部预检”，获取真实结果。未执行不代表失败。"}</span>
          </div>
          {report && <p className="platform-demo__detail" role="status">{`${stages[report.stage]}环境 · ${count}/${rows.length} 项已核验 · ${new Date(report.checkedAt).toLocaleTimeString()}`}</p>}
          {error && <p className="platform-demo__notice" role="alert">{error}</p>}
          {report && !report.scopeKey && <p><a href={productGateHref("/platform-check")}>登录以核验工作空间</a></p>}
          <div className="platform-demo__checks" aria-busy={busy === "report"}>
            {checkGroups.map(({ code, title, icon }) => {
              const checks = rows.filter(({ group }) => group === code);
              const verified = checks.filter(({ id }) => report?.checks[id]?.state === "verified").length;
              return (
                <Card className="platform-demo__card platform-demo__check-card" key={code}>
                  <header className="platform-demo__check-heading">
                    <Icon name={icon} size="md" aria-hidden="true" />
                    <div className="platform-demo__group-title">
                      <h3>{code}·{title}</h3>
                      <p>{busy === "report" ? `核验中：${checks.length}项` : report ? `通过：${verified}/${checks.length}项` : `待核验：${checks.length}项`}</p>
                    </div>
                  </header>
                  <ul className="platform-demo__check-list">
                    {checks.map(({ id, name }) => {
                      const result = report?.checks[id];
                      return (
                        <li className="platform-demo__check" key={id}>
                          <strong>{name}</strong>
                          {busy === "report" ? <StatusBadge tone="info" dot>核验中</StatusBadge> : <CheckBadge state={result?.state ?? "waiting"} />}
                          <p className="platform-demo__detail">{result?.detail ?? (busy === "report" ? "等待预检结果" : "预检后显示结果与处理原因")}</p>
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
            title={<span id="platform-actions-title">2. 真实调用</span>}
            description="先通过对应预检并使用登记的验收账号。每次只执行一项；计量会入账，模型调用会消耗额度，Runos 会执行固定转换样本。"
          />
          <ul className="platform-demo__actions">
            {actions.map(({ probe, name, detail }) => {
              const outcome = outcomes[probe];
              const receipt = outcome?.receipt;
              const directModel = probe === "atlas-model-inference";
              return (
                <li className="platform-demo__action" key={probe}>
                  <Card className="platform-demo__card platform-demo__action-card">
                    <header className="platform-demo__action-title">
                      <h3>{name}</h3>
                      <span role="status">{busy === probe ? <StatusBadge tone="info" dot>调用中</StatusBadge> : outcome?.error ? <StatusBadge tone="warning" dot>待处理</StatusBadge> : <CheckBadge state={receipt ? "verified" : "waiting"} />}</span>
                    </header>
                    <div className="platform-demo__action-content">
                      <p className="platform-demo__detail">{detail}</p>
                      <p className="platform-demo__detail">
                        {report?.actionDetails?.[probe] ?? "先运行接入预检"}
                      </p>
                      {directModel && !!report?.atlasModelChoices?.length && (
                        <NativeSelect
                          aria-label="Atlas 直调模型"
                          value={modelCode}
                          onChange={(event) => setModelCode(event.target.value)}
                          disabled={busy !== null || !report.actions[probe]}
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
                            <h4>{outcome?.error ? "上次成功回执" : "调用回执"}</h4>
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
                    <footer className="platform-demo__action-button card-action-row">
                      <Button variant="outline" onClick={() => run(probe)} disabled={busy !== null || !report?.actions[probe] || (directModel && !modelCode)}>
                        {busy === probe ? "正在调用…" : receipt && !outcome?.error ? "再次核对回执" : "执行此项验证"}
                      </Button>
                    </footer>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="platform-demo__section" aria-labelledby="platform-logout">
          <SectionHeader icon="clipboard" title={<span id="platform-logout">3. 人工联调</span>}
            description="以下项目需在另一产品或平台侧操作。本页不会将预检通过视作人工联调完成。" />
          <div className="platform-demo__checks">
            {checkGroups.filter(({ code }) => manualChecks.some(({ group }) => group === code)).map(({ code, title, icon }) => {
              const checks = manualChecks.filter(({ group }) => group === code);
              return <Card className="platform-demo__card platform-demo__check-card" key={code}>
                <header className="platform-demo__check-heading">
                  <Icon name={icon} size="md" aria-hidden="true" />
                  <div className="platform-demo__group-title"><h3>{code}·{title}</h3><p>需人工核对：{checks.length}项</p></div>
                </header>
                <ul className="platform-demo__check-list">
                  {checks.map(({ title: name, detail }) => <li className="platform-demo__check" key={name}>
                    <strong>{name}</strong>
                    <StatusBadge tone="neutral" dot>需人工核对</StatusBadge>
                    <p className="platform-demo__detail">{detail}</p>
                  </li>)}
                </ul>
              </Card>;
            })}
          </div>
        </section>
      </div>
    </ProductContent>
  );
}
