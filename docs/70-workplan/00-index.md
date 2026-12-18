# 70-workplan - Build plan and batch tracker

[生产 v0.4.14 基础业务验收](62-vxtpl-staged-implementation.md#生产优先交付)。正式站已上线，验证工作台、新挑战和同一记录刷新，接入预检 10/10。同一工作区的 C3 全链路仍待验证。

[VT04 C3 当前版本回执](62-vxtpl-staged-implementation.md#vt04-续批--c3-当前版本开通回执)。独立 PR #128 补齐当前版本绑定和历史回执的自动补发。真实回执与临时入口仍待验证。

2026-12-18：[受限候选入口准备](62-vxtpl-staged-implementation.md#受限候选入口准备)。精确候选完成 Linux standalone 构建、隔离数据库初始化和本地 HTTP 复核。临时 HTTPS 入口、双端登记与真实平台回执仍待完成。

2026-12-18：[生产优先交付](62-vxtpl-staged-implementation.md#生产优先交付)。生产账本补登与 `0004–0006` 完成，DS 稳定三包已发布并从 Registry 逐件校验。FW 稳定发布控制已合入，私有源准备见 FW PR #30。

2026-12-18：[FW 主干工程复验与设计参考](62-vxtpl-staged-implementation.md#fw-工程复验与设计基线)。修正旧 DS pin，合入后的工程验收通过，回读了设计参考。Beta 环境另行规划。

2026-12-18：[DS／FW 稳定版候选与产品组合验收](62-vxtpl-staged-implementation.md#dsfw-稳定版候选与产品组合验收)。DS 稳定版预演通过，预演三包与 FW 四个本地候选通过 vxtpl 严格安装及 253 项应用测试。隔离组合的 10 条离线 HTTP 核验通过。

2026-12-18：[VT05／VT06 失败回执与生成器验收](62-vxtpl-staged-implementation.md#vt05vt06-续批--失败回执与生成器验收)。助手任务保留同一请求的上游回执编号，正式生成器补齐 Node 版本文件与回归检查。

2026-12-18：[VT05／VT06 原任务号与重启验收](62-vxtpl-staged-implementation.md#vt05vt06-续批--原任务号与重启验收)。产品和独立副本各通过 252 项测试。真实隔离 PostgreSQL 验证未领取任务可显式恢复、已领取任务保留原任务号且不重复派发。

2026-12-18：[VT05／VT06 服务端执行与模板复制](62-vxtpl-staged-implementation.md#vt05vt06-续批--服务端执行与模板复制验收)。响应后执行已通过 PostgreSQL 路由实测。独立副本通过安装、构建、252 项测试和基础路由启动，完整接线验收仍开放。

2026-12-18：[VT05 vxtpl 接入正式 AI RC](62-vxtpl-staged-implementation.md#vt05--vxtpl-接入正式-ai-rc)。正式包、任务和文本附件已接线，隔离 PostgreSQL、桌面和移动端验收通过。后台调度、其他附件类型和真实平台仍开放。

2026-12-18：[VT05 AI RC 首次正式发布](62-vxtpl-staged-implementation.md#vt05--ai-rc-首次正式发布)。私有 AI 双包 `1.0.0-rc.0` 已发布，重新下载、完整性与精确版本隔离安装通过。下一段为产品开发分支接线。

2026-12-17：[VT05 主干合入与正式只读验收](62-vxtpl-staged-implementation.md#vt05--主干合入与正式只读验收)。三个前置 PR 与 FW 测试夹具修复均已合入。新 FW 主干 CI、AI 精确产品验收及只读打包已通过，控制仓原生审批后只读验证已通过，AI 专用写凭证已配置，正式写入待 GitHub 环境审批。

2026-12-17：[VT05 可复跑 PostgreSQL 验收与 AI 发布控制](62-vxtpl-staged-implementation.md#vt05-续批--可复跑-postgresql-验收与-ai-发布控制)。隔离 PostgreSQL 验收 5 项通过，vxtpl #124、FW #27、控制仓 #9 已提交。正式只读验收与 AI 包发布待受审主干和具体环境审批。

2026-12-17：[VT05 AI RC 候选与任务持久化](62-vxtpl-staged-implementation.md#vt05-续批--ai-rc-候选与任务持久化)。候选两包安装后通过 vxtpl PostgreSQL 并发与回执恢复验证，AI 发布及任务／附件接口待接。

2026-12-17：[VT05 小影侧栏与协作空间](62-vxtpl-staged-implementation.md#vt05-首批--小影侧栏与协作空间)。已通过助手入口、确认、授权技能、画布与标签页恢复的开发验收。下一步为 AI 包正式接入和任务／附件服务端能力。

2026-12-17：[VT04 运营接入与客户验收](62-vxtpl-staged-implementation.md#vt04--运营接入与客户验收)。已接通运营只读预检、客户侧显式验证与成功回执恢复。真实隔离平台验收仍开放，下一开发批次为 VT05。

2026-12-17：[VT03 双端门禁与应用 Header](62-vxtpl-staged-implementation.md#vt03-续批--双端门禁和应用-header)。共享公开入口、运营准入外壳和注册回调恢复已完成开发验收。真实双端身份与生产稳定版采用仍待验收，下一批为 VT04。

2026-12-17：[VT03 首批首页、内容宽度与用户面板](62-vxtpl-staged-implementation.md#vt03-首批--首页内容宽度与用户面板)。复用 FW 首页区块和 DS 宽度容器，四项显示偏好可跨页保留，已验证挑战结果回显。完整模板交付范围及其余批次已登记。

2026-12-17：[VT02 Opera 真实客户端登记回读](68-rp03-framework-app-preparation.md#2026-12-17--vt02-opera-真实客户端登记回读)。正式租户已启用并有登录观测。正式运营、预发布租户与预发布运营均未接入。真实双端验收待选定隔离环境并建立独立注册。

2026-12-17：[VT02 运营登录落地与真实平台勘验](68-rp03-framework-app-preparation.md#2026-12-17--vt02-运营登录落地与真实平台勘验)。独立运营回跳页、服务端准入及客户会话隔离通过本地验证和开发分支 CI。现役 v0.4.12 已证实客户可到 Accounts 登录入口，运营准入 API 未上线，真实验收待目标环境与注册。

2026-12-17：[RP04 vxtpl 开发分支采用已发布 RC](68-rp03-framework-app-preparation.md#2026-12-17--rp04-vxtpl-开发分支采用已发布-rc)。正式私有 registry 三包已锁定，启动挂载与开发分支 CI 通过。VT02 第 4 项完成开发接线，稳定版进主干和第 5 项真实平台验收仍开放。

2026-12-17：[RP03 FW App RC 私有双包已生成](68-rp03-framework-app-preparation.md#2026-12-17--rp03-合入打包修复并启动新主干验收)。主干 CI、五类证据和 14 项 vxtpl 候选适配通过。控制仓只读验收、预演和正式写入均通过，双包已从私有 registry 下载复核。RP03 完成，RP04 进入采用验收。

2026-12-17：[RP03 FW 主干只读验收与打包修复](68-rp03-framework-app-preparation.md#2026-12-17--rp03-fw-主干验收与私有打包修复) 已合入 FW PR22，主干 RC 五类验收和 14 项 vxtpl 候选适配通过。只读打包入口修复已提交 FW 草稿 PR26。RP03、RP04 仍开放。

2026-12-17：[VT02 双端路由接线](68-rp03-framework-app-preparation.md)通过 PR122 合入。客户开关与独立运营路由已进入主干，生产启动和真实注册仍待完成。

2026-12-17：[VT02 运营授权与审计持久化](68-rp03-framework-app-preparation.md)通过 PR121 合入。实际 PostgreSQL 验证权限隔离、撤权与审计，生产挂载和授权登记待完成。

2026-12-17：[VT02 身份启动 Redis 接线](68-rp03-framework-app-preparation.md)通过 PR120 合入。实际 Redis 与本地 FW App RC 联合验证通过，生产装配与真实平台仍待完成。

2026-12-17：[VT02 部署预检](68-rp03-framework-app-preparation.md)通过 PR119 合入。复用包组合与双端注册校验，生产启动装配和真实平台仍待完成。

2026-12-17：[FW App RC 版本演练](68-rp03-framework-app-preparation.md)以 5b2626e 验证两包 1.0.0-rc.0、冻结锁文件、精确打包依赖及 12 项 vxtpl 适配。正式受保护发布仍待组织开通。

2026-12-17：[FW App 候选组装验证](68-rp03-framework-app-preparation.md)用 GitHub Packages 正式 DS RC 和两份 FW 1.0.0-rc.0 本地候选验证 vxtpl 最新主分支，12 项适配、外壳 SSR 和 server 入口通过。私有仓发布保护仍待开通。

2026-12-16：[RP03 FW App 发布准备与 RP04 前置](68-rp03-framework-app-preparation.md)已接入正式 DS RC。FW PR22 全量 CI 与五类本地 RC 证据通过。vxtpl PR115 验收源码、PR117 Node 24 及 PR118 包组合门禁均已合入。FW 私有仓发布保护、受保护合入和正式验收待完成。

2026-12-16：[RP02三包RC正式发布](67-rp-source-pr-and-ci.md)已完成，三个registry完整性和隔离安装通过。发布与采用剩RP03、RP04两批。产品5批、S6的4项与原AF/PF义务重叠不相加。

2026-12-16：[RP02–RP04续批](66-rp-single-maintainer-candidate.md)登记DS RC版本、实际启用DS单人维护保护；FW保护写入403/422继续记录；候选组合与产品importer验证推进。实际发包/采用仍3批开放。

2026-12-16: [RP01–RP04包发布与采用](65-rp-package-release.md)已实施仓内发布规则、DS/FW流程和产品组合检查；真实发包/安装仍受远端保护与独立人审阻断。VT02仍3/5，五个产品批次未关闭。

2026-12-16: [VT02续批客户切换与可信启动](64-vxtpl-vt02-customer-cutover.md)补齐现役路由/业务身份切换、跨bundle宿主和启动生命周期；整体仍剩正式采用、真实平台2项。

2026-12-16: [vxtpl 分步实施 VT01–VT06](62-vxtpl-staged-implementation.md) 已开始；VT01处理现役基线与Node24，正式Framework包消费逐批迁移。

2026-12-16: [VT02双端身份接线](63-vxtpl-vt02-identity.md)仓内实现和隔离候选已验证；3/5完成，正式依赖/挂载与真实平台2项开放，仍5个产品批次未关闭。

vxtpl is built incrementally. Each batch is one PR with machine-checked
acceptance (self-rectify runbook batches A-G). Authority for the plan: platform
repo `docs/30-design/product_240_repo-template.md` section 7.

Batch rows below are dated records of what was built and accepted. They are
vxtpl's history: a repo copied from vxtpl deletes this tracker and starts its own
rather than inheriting one.

## App template foundation

[Template foundation batches](10-template-foundation-batches.md) tracks the
HTML 1.12 implementation and acceptance.

## Batch 1 (governance shell) - runbook batches A-D

| Batch | Scope | Acceptance | State |
|-------|-------|-----------|-------|
| A | Root files + branch-protection ruleset | first-push succeeds; `git diff --check` clean | done |
| B | Four-layer secret hygiene (gitleaks) | `gitleaks detect` full history 0 hits; CI `gitleaks` green | done |
| C | SCA hard gate (osv-scanner) | `osv-scanner scan -L pnpm-lock.yaml --config .osv-scanner.toml` -> No issues found; CI `audit` green | done |
| D | Docs skeleton + CI aggregate + package.json + instantiate script + checklists | `check-docs-numbering.mjs --strict` exit 0; `pnpm type-check:all` passes; CI five jobs green | done |
| A (finish) | Apply `main-ruleset.json` | `gh api repos/vxture/<repo>/rulesets` has a branch ruleset with the five required contexts | done (ruleset id 19214235, active) |

Batch 1 done = runbook batches A-D machine-checks all green + ruleset applied.
**Batch 1 is COMPLETE**: all five required checks (`quality-gate` / `build` /
`test-coverage` / `audit` / `gitleaks`) green on `main`, ruleset active, repo
public with secret scanning + push protection enabled.

## Batch 2 (platform integration + DB baseline) - COMPLETE

Offline Mock-green. Each sub-batch was one PR (squash-merged).

| Sub-batch | Scope | State |
|-----------|-------|-------|
| 2a | App-profile scaffold (Next.js standalone, `@vxtpl/*` workspace, Dockerfile, compose, real CI build) | done (#2) |
| 2b | C1 OIDC RP - five `/auth/*` endpoints, RS256-only, `__Host-` cookie, Redis session, roles gate (guards arda #27/#28) | done (#3) |
| 2c | C2 entitlement - envelope v3, gating/CTA, resolver + Mock + 45s cache, quota, capability mechanism, deep-link | done (#4) |
| 2d | C3 - provisioning webhook (HMAC/idempotency/seq) + usage buffer/flush (409-terminal); persistence port + in-memory | done (#5) |
| 2e | Business-face DB baseline - DDL three-part (vx_provision/local_authz/local_usage) + service role + column locks + Prisma lockstep guardrail | done (#6) |
| 2f | Offline verification pages - tier x status gating matrix + channel-status probe | done (#7) |
| 2g | `.env.example` completed with the platform-integration keys; batch-2 finalize | done (#8) |

Deferred to later batches: the Prisma-backed runtime stores (need a live DB ->
batch 3), the `@vxture/shared` value-domain dependency (needs CI `NODE_AUTH_TOKEN`
-> TD-001), S2S / tool-protocol / agent-server (agent profile, pre-decisions
pending), and the deploy pipeline (batch E).

## Later batches

| Batch | Scope |
|-------|-------|
| 3 | Online integration against real platform endpoints - the open frontier. Code-side work landed in batch F; what remains is platform-side registration (see `docs/50-deployment/10-platform-registration-checklist.md`) and a first verified live call |
| 4 | First product created by copying vxtpl and running `rename-product.mjs`, full end-to-end |
| E | Deploy pipeline - **authored and infra-verified**: `deploy`/`build`/`db-init` workflows + `tailnet-ssh-connect` + `deploy.sh` exercised end-to-end against the `vxtpl` demo instantiation on worker02 (`/srv/md0/vxtpl`), GHCR primary + ACR fallback. Four real production tag deploys (v0.1.0-v0.1.3) plus a gated `db-init apply` all succeeded; `vxtpl.vxture.com` serves the live app with the business-face DB connected. `rollback.yml` remains unexercised (no rollback has been needed). |

## Batch F (product-grade exemplar) - COMPLETE

One PR. Repositions vxtpl from a placeholder skeleton to a deployed product that
is also the reference build (ADR-001), and closes the integration gaps that made
"really calls Atlas and Runos" untrue.

| Item | Scope | State |
|------|-------|-------|
| F1 | Placeholder removal - `__PRODUCT_CODE__` family baked to literals across workflows, compose, DDL, edge vhost (renamed to `vxtpl.vxture.com.conf` with its real port), app source; `instantiate.mjs` and the build-time substitution step deleted | done |
| F2 | `rename-product.mjs` - site-aware copy-and-rename (raw/snake/upper), renames paths as well as contents, refuses to rewrite vxtpl's own history | done |
| F3 | S2S token exchange (ADR-003) - per-call minting with identity-keyed cache; `ATLAS_S2S_TOKEN` / `RUNOS_S2S_TOKEN` removed | done |
| F4 | Runos MCP client - real `discover`/`resolve`/`invoke`/`report_outcome` over `POST /v1/mcp`, wired to chat skill selection; fixed a well-known probe that read a field Runos never emits | done |
| F5 | Session-bound `/api/chat` - entitlement, S2S identity and Atlas attribution all follow the signed-in workspace; usage metering given its first producer | done |
| F6 | Correctness against the verified Atlas contract - tenant UUID from the token, generated `requestId`, three error-body shapes, honest absent-vs-zero usage, catalog collapsed to endpoints that actually route | done |
| F7 | Deployed-stage mock guard, `/auth/login` config guard, sign-in/out control, single-label host acceptance | done |
| F8 | Docs - product definition, three ADRs, app-workspace and copy-a-product guides, rewritten checklists and indices | done |
| F9 | Adversarial review pass (contract fidelity / deploy safety / security / rename script / internal consistency), 19 confirmed findings all fixed | done |

Acceptance: `pnpm type-check:all`, `pnpm test` (129 tests, up from 89),
`pnpm lint:docs-numbering`, `pnpm lint:data-design` all green; `next build`
compiles and prerenders; `/api/health`, `/api/status`, `/api/chat` and
`/api/platform-check` verified against a running instance, including tier gating
(403 on an out-of-tier skill) and the deployed-stage guards.

The new tests are weighted at the three wire contracts, because those are the
failures that cannot be reproduced locally: the S2S mint form and its
identity-keyed cache, the Atlas tenant-UUID/usage/error-shape traps, and the
Runos `_meta` placement, accept header, and HTTP-200-with-isError shape.

The F9 review is worth recording for what it caught rather than for passing: the
most valuable finding was that `delegation_token` was carrying the end-user's
access token, whose `aud` is vxtpl's own client id, where Runos verifies it
against `aud=runos` - so every skill invocation would have failed with
`caller_error/invalid_delegation`, and would have read as a Runos fault rather
than ours. It was invisible locally because the production capability catalog is
empty, so the call never reaches invoke today. Also caught: a widened
cleartext-egress rule that admitted public IPv6 literals, a missing
`account_status` gate that let a suspended account keep spending, a webhook that
would 500-and-retry forever on a deployed stage without C2, and a
retag-by-digest path that could ship a `DEPLOY_STAGE=dev` image to production and
silently disable the mock guard.

What batch F does NOT deliver is a verified live call - that needs the
platform-side rows in `docs/50-deployment/10-platform-registration-checklist.md`
and is batch 3.
