import { randomUUID } from "node:crypto";
import type { AiAttachment } from "@vxturestudio/ai-framework/contracts";
import type { AiActor, AiStore, CasValue } from "@vxturestudio/ai-framework-server";
import { BRAND } from "@vxtpl/shared/brand";
import { ASSISTANT_ATTACHMENT_SCOPE_CAPACITY } from "../chat/assistant-attachment-policy";
import { AiAttachmentCapacity, assistantAttachmentOwner, attachmentReferences, matchAttachmentDocuments } from "./ai-attachments";

type FileRow = AiAttachment & { content: string };

function createLocalAssistantStorage() {
  const states = new Map<string, CasValue>();
  const attachments = new Map<string, FileRow[]>();
  const store: AiStore = {
    async load(key) { return states.get(key) ?? null; },
    async compareExchange(key, expected, value) {
      if ((states.get(key)?.version ?? 0) !== expected) return false;
      states.set(key, { version: expected + 1, value });
      return true;
    },
  };
  return {
    deploymentId: `local-assistant-${randomUUID()}`,
    store,
    async loadAttachments(actor: AiActor, files: readonly AiAttachment[]) {
      return matchAttachmentDocuments(files, attachments.get(assistantAttachmentOwner(actor)) ?? []);
    },
    async saveAttachments(actor: AiActor, files: readonly FileRow[]) {
      const key = assistantAttachmentOwner(actor);
      const rows = attachments.get(key) ?? [];
      if (rows.length + files.length > ASSISTANT_ATTACHMENT_SCOPE_CAPACITY) throw new AiAttachmentCapacity();
      attachments.set(key, [...rows, ...files]);
      return attachmentReferences(files);
    },
  };
}

// Next can reload the route module during a local session.
const key = Symbol.for(`vxture.product.${BRAND.productCode}.local-assistant.v1`);
const processState = globalThis as typeof globalThis & { [key: symbol]: ReturnType<typeof createLocalAssistantStorage> | undefined };
export function localAssistantStorage() {
  return processState[key] ??= createLocalAssistantStorage();
}
