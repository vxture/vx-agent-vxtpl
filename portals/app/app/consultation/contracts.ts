export const CONSULTATION_MAX_LENGTH = 500;
export const CONSULTATION_PATH = "/api/consultation";

export interface ConsultationSource {
  id: string;
  kind: "knowledge" | "web";
  title: string;
  excerpt: string;
  location?: string;
  links: string[];
}

export type RetrievalStatus = "found" | "empty" | "unavailable" | "denied" | "not_configured" | "skipped";

export interface ConsultationAnswer {
  paragraphs: { text: string; citations: string[] }[];
  gaps: string[];
  sources: ConsultationSource[];
  retrieval: { knowledge: RetrievalStatus; web: RetrievalStatus };
}
