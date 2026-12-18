/** Content boundary shared by templates and product adapters. No network or router. */
export function permittedAgentHref(value: string | undefined): string | undefined {
  if (!value || value !== value.trim() || /[\\\u0000-\u0020\u007f]/.test(value)) return;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const url = new URL(value);
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return url.href;
  } catch { /* Invalid references have no navigation action. */ }
}

export interface AgentEvidence {
  readonly id: string;
  readonly title: string;
  readonly version: string;
  readonly href?: string;
  readonly unavailable?: boolean;
}
