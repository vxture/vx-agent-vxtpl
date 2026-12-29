/**
 * Client for checking workspace access before opening the assistant.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Client
 * @author AI-Generated
 * @date 2026-11-25
 */

import type { GatedOption } from "./catalog";

export interface ChatContext {
  scopeKey: string;
  productAccess: boolean;
  atlasSource: "live" | "mock";
  skills: GatedOption[];
}

export class ChatRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
    message: string,
  ) {
    super(message);
  }
}

export async function readChatContext(signal: AbortSignal): Promise<ChatContext> {
  const response = await fetch("/api/chat?view=assistant", {
    cache: "no-store", signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
  });
  const body = await response.json().catch(() => null) as (ChatContext & { code?: string; error?: string }) | null;
  if (!response.ok || !body) {
    const message = response.status === 502 || response.status === 504
      ? "\u6682\u672a\u6536\u5230\u6a21\u578b\u56de\u590d\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5\u3002"
      : `Unable to complete the request (HTTP ${response.status}).`;
    throw new ChatRequestError(response.status, body?.code, body?.error ?? message);
  }
  if (!body.scopeKey) throw new ChatRequestError(503, "SESSION_UNAVAILABLE", "Workspace verification is unavailable.");
  return body;
}
