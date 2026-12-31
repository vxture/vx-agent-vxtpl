import type { ConsultationAnswer, ConsultationSource } from "./contracts";

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

export function citationLink(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 2048) return;
  try {
    const url = new URL(value);
    if (["http:", "https:"].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch { /* Unavailable as an external reference. */ }
}

export function knowledgeSources(value: unknown): ConsultationSource[] {
  const response = record(value);
  if (response?.format !== "karda-knowledge-supply/v1" || !Array.isArray(response.items)) throw Error("Invalid knowledge response");
  const sources: ConsultationSource[] = [];
  for (const raw of response.items.slice(0, 6)) {
    const item = record(raw);
    if (typeof item?.body !== "string" || !item.body.trim() || typeof item.releaseId !== "string" ||
        item.verificationState !== "reviewed_release") continue;
    const location = record(item.locator);
    const range = Number.isInteger(location?.start) && Number.isInteger(location?.end) ? ` · ${location?.start}–${location?.end}` : "";
    const link = citationLink(item.uri);
    sources.push({
      id: `K${sources.length + 1}`, kind: "knowledge",
      title: typeof item.title === "string" && item.title.trim() ? item.title.slice(0, 140) : "KARDA 知识条目",
      excerpt: item.body.slice(0, 1400), location: item.releaseId + range, links: link ? [link] : [],
    });
  }
  return sources;
}

export function groundedParagraphs(raw: string, sources: ConsultationSource[]): Pick<ConsultationAnswer, "paragraphs" | "gaps"> {
  const parsed = record(JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, "")));
  if (!Array.isArray(parsed?.paragraphs) || !Array.isArray(parsed.gaps)) throw Error("Invalid answer");
  const allowed = new Set(sources.map(source => source.id));
  const paragraphs = parsed.paragraphs.slice(0, 8).map(value => {
    const paragraph = record(value);
    if (typeof paragraph?.text !== "string" || !paragraph.text.trim() || !Array.isArray(paragraph.citations) || !paragraph.citations.length ||
        paragraph.citations.some(id => typeof id !== "string" || !allowed.has(id))) throw Error("Invalid citation");
    return { text: paragraph.text.trim().slice(0, 2000), citations: [...new Set<string>(paragraph.citations)] };
  });
  const gaps = parsed.gaps.filter((gap): gap is string => typeof gap === "string" && !!gap.trim()).slice(0, 5).map(gap => gap.trim().slice(0, 360));
  if (!paragraphs.length && !gaps.length) throw Error("Empty answer");
  return { paragraphs, gaps };
}
