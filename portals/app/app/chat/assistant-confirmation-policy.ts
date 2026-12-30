import type { AiConfirmationMode } from "@vxturestudio/ai-framework/contracts";
import { DOCUMENT_CONVERSION_SKILL, WEB_SEARCH_SKILL } from "./types";

/** Shared product availability; Framework owns the modes and their semantics. */
export const DISABLED_ASSISTANT_CONFIRMATION_MODES: readonly AiConfirmationMode[] = ["autonomous"];

/** These fixed adapters only read or transform content. Catalog-discovered skills
 * can resolve to executors, so their display labels cannot establish safety. */
export function requiresSkillConfirmation(skillCode: string): boolean {
  return skillCode !== DOCUMENT_CONVERSION_SKILL && skillCode !== WEB_SEARCH_SKILL;
}
