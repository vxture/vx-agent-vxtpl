import type { PrismaClient } from "@prisma/client";

const MAX_SCOPE_DOCUMENT = 16_777_216;
const MAX_VERSION = Number.MAX_SAFE_INTEGER;

function assertKey(key: string) {
  if (!/^ai:[a-f0-9]{64}$/.test(key)) throw new Error("Invalid AI scope key");
}

/** Product-owned CAS. Structure and grants are installed separately through db-init. */
export function createAiScopeStore(db: Pick<PrismaClient, "aiScopeState" | "$executeRaw">) {
  return {
    async load(scopeKey: string) {
      assertKey(scopeKey);
      const row = await db.aiScopeState.findUnique({
        where: { scopeKey }, select: { version: true, value: true },
      });
      if (!row) return null;
      const version = Number(row.version);
      if (!Number.isSafeInteger(version) || version < 1 || !row.value.length || row.value.length > MAX_SCOPE_DOCUMENT) {
        throw new Error("Invalid AI scope state");
      }
      return { version, value: row.value };
    },
    async compareExchange(scopeKey: string, expected: number, value: string) {
      assertKey(scopeKey);
      if (!Number.isSafeInteger(expected) || expected < 0 || expected >= MAX_VERSION ||
        !value.length || value.length > MAX_SCOPE_DOCUMENT) throw new Error("Invalid AI scope update");
      if (expected === 0) {
        const count = await db.$executeRaw`
          INSERT INTO vxtpl_ai.scope_state (scope_key, version, value)
          VALUES (${scopeKey}, 1, ${value})
          ON CONFLICT (scope_key) DO NOTHING
        `;
        return count === 1;
      }
      const result = await db.aiScopeState.updateMany({
        where: { scopeKey, version: BigInt(expected) },
        data: { version: { increment: 1n }, value },
      });
      return result.count === 1;
    },
  };
}
