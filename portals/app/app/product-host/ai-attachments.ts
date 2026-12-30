import { createHash, randomUUID } from "node:crypto";
import type { AiAttachment } from "@vxturestudio/ai-framework/contracts";
import type { AiActor } from "@vxturestudio/ai-framework-server";
import type { PrismaClient } from "@prisma/client";
import {
  ASSISTANT_ATTACHMENT_BYTES, ASSISTANT_ATTACHMENT_COUNT, ASSISTANT_ATTACHMENT_SCOPE_CAPACITY,
} from "../chat/assistant-attachment-policy";

export function assistantAttachmentOwner(actor: AiActor) {
  const { productId, deploymentId, plane, key, generation } = actor.scope;
  return createHash("sha256").update(JSON.stringify([actor.principal, productId, deploymentId, plane, key, generation])).digest("hex");
}

export class AiAttachmentCapacity extends Error {}

type AttachmentRow = AiAttachment & { content: string };

export function attachmentReferences(files: readonly AttachmentRow[]): AiAttachment[] {
  return files.map(({ id, name, mediaType, bytes }) => ({ id, name, mediaType, bytes }));
}

export function matchAttachmentDocuments(files: readonly AiAttachment[], rows: readonly AttachmentRow[]) {
  const documents: { name: string; text: string }[] = [];
  for (const file of files) {
    const row = rows.find(item => item.id === file.id);
    if (!row || row.name !== file.name || row.mediaType !== file.mediaType || row.bytes !== file.bytes) return null;
    documents.push({ name: row.name, text: row.content });
  }
  return documents;
}

export async function parseAssistantFiles(raw: unknown) {
  const { parseAiAttachment } = await import("@vxturestudio/ai-framework/contracts");
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > ASSISTANT_ATTACHMENT_COUNT) throw Error("Invalid file list");
  return raw.map((file: unknown) => {
    if (!file || typeof file !== "object" || !("name" in file) || !("data" in file) ||
      typeof file.name !== "string" || typeof file.data !== "string" ||
      !/\.(?:txt|md)$/i.test(file.name) || !/^[a-zA-Z0-9+/]+={0,2}$/.test(file.data)) throw Error("Invalid text file");
    const bytes = Buffer.from(file.data, "base64");
    if (bytes.toString("base64") !== file.data || bytes.length > ASSISTANT_ATTACHMENT_BYTES) throw Error("Invalid text encoding");
    const content = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    if (!content.trim() || /[\u0000-\u0008\u000B-\u000C\u000E-\u001F]/.test(content)) throw Error("Invalid text content");
    const reference = parseAiAttachment({ id: randomUUID(), name: file.name,
      mediaType: /\.md$/i.test(file.name) ? "text/markdown" : "text/plain", bytes: bytes.length });
    return { ...reference, content };
  });
}

export async function saveAiAttachments(
  db: PrismaClient, actor: AiActor, files: Awaited<ReturnType<typeof parseAssistantFiles>>,
): Promise<readonly AiAttachment[]> {
  const key = assistantAttachmentOwner(actor);
  await db.$transaction(async transaction => {
    // Serialize the per-scope quota and insert without exposing a cross-scope count.
    await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
    await transaction.$executeRaw`SELECT vxtpl_ai.prune_expired_attachments(${key})`;
    const count = await transaction.aiAttachment.count({ where: { ownerKey: key } });
    if (count + files.length > ASSISTANT_ATTACHMENT_SCOPE_CAPACITY) throw new AiAttachmentCapacity();
    await transaction.aiAttachment.createMany({ data: files.map(file => ({ ...file, ownerKey: key })) });
  });
  return attachmentReferences(files);
}

export async function loadAiAttachments(db: PrismaClient, actor: AiActor, files: readonly AiAttachment[]) {
  if (!files.length) return [];
  if (files.length > ASSISTANT_ATTACHMENT_COUNT || files.some(file => file.bytes > ASSISTANT_ATTACHMENT_BYTES ||
    !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(file.id))) return null;
  const rows = await db.aiAttachment.findMany({ where: {
    ownerKey: assistantAttachmentOwner(actor),
    id: { in: files.map(file => file.id) },
    expiresAt: { gt: new Date() },
  } });
  return matchAttachmentDocuments(files, rows);
}
