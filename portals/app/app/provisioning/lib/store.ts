/**
 * Persists provisioning deliveries and their monotonic workspace state.
 * @package @vxtpl/app
 * @layer Infrastructure
 * @category Persistence
 * @author AI-Generated
 * @date 2026-11-26
 */

import { prismaEnabled } from "../../lib/db";
import { PrismaProvisioningStore } from "./prisma-store";

export type ProvisioningStatus = "provisioned" | "deprovisioned";
export type ApplyResult = "processed" | "duplicate" | "stale";
export interface ProvisioningChange {
  workspaceId: string;
  product: string;
  seq: number;
  type: string;
  deliveryId?: string;
  status?: ProvisioningStatus;
}

export interface ProvisioningStore {
  apply(change: ProvisioningChange, initialize?: () => Promise<void> | void): Promise<ApplyResult>;
  instanceStatus(workspaceId: string, product: string): Promise<string | null>;
  instanceEvidence(workspaceId: string, product: string): Promise<{ status: string | null; acknowledged: boolean }>;
  isCurrentProvisioned(change: ProvisioningChange): Promise<boolean>;
  hasAcknowledgement(change: ProvisioningChange): Promise<boolean>;
  recordAcknowledgement(change: ProvisioningChange): Promise<void>;
}

export function acknowledgementPrefix(workspaceId: string, product: string): string {
  return `ack:bound:${product}:${workspaceId}:`;
}

export function acknowledgementKey(change: ProvisioningChange): string {
  // Historical ack: rows can represent legacy platform receipts without generation binding.
  return acknowledgementPrefix(change.workspaceId, change.product) + change.seq;
}

export class InMemoryProvisioningStore implements ProvisioningStore {
  private delivered = new Set<string>();
  private acknowledged = new Set<string>();
  private current = new Map<string, { seq: number; status?: ProvisioningStatus }>();
  private tail = Promise.resolve();

  async apply(change: ProvisioningChange, initialize?: () => Promise<void> | void): Promise<ApplyResult> {
    const pending = this.tail.then(async (): Promise<ApplyResult> => {
      const { workspaceId, product, seq, deliveryId } = change;
      const key = JSON.stringify([workspaceId, product]);
      if (deliveryId && this.delivered.has(deliveryId)) return "duplicate";
      if (!change.status) {
        if (deliveryId) this.delivered.add(deliveryId);
        return "processed";
      }
      const previous = this.current.get(key);
      if (previous && previous.seq >= seq) return "stale";
      await initialize?.();
      this.current.set(key, { seq, status: change.status ?? previous?.status });
      if (deliveryId) this.delivered.add(deliveryId);
      return "processed";
    });
    this.tail = pending.then(() => {}, () => {});
    return pending;
  }

  async instanceStatus(workspaceId: string, product: string): Promise<string | null> {
    return this.current.get(JSON.stringify([workspaceId, product]))?.status ?? null;
  }

  async instanceEvidence(workspaceId: string, product: string) {
    const row = this.current.get(JSON.stringify([workspaceId, product]));
    return {
      status: row?.status ?? null,
      acknowledged: row?.status === "provisioned" && this.acknowledged.has(acknowledgementPrefix(workspaceId, product) + row.seq),
    };
  }

  async isCurrentProvisioned(change: ProvisioningChange): Promise<boolean> {
    const row = this.current.get(JSON.stringify([change.workspaceId, change.product]));
    return row?.seq === change.seq && row.status === "provisioned";
  }

  async hasAcknowledgement(change: ProvisioningChange): Promise<boolean> {
    return this.acknowledged.has(acknowledgementKey(change));
  }

  async recordAcknowledgement(change: ProvisioningChange): Promise<void> {
    this.acknowledged.add(acknowledgementKey(change));
  }
}

// Keep the offline store shared across Next route bundles.
const state = globalThis as typeof globalThis & { __vxtplProvisioningStore?: { override: ProvisioningStore | null; memo: ProvisioningStore | null } };
const slot = state.__vxtplProvisioningStore ??= { override: null, memo: null };

export function getProvisioningStore(): ProvisioningStore {
  if (slot.override) return slot.override;
  return slot.memo ??= prismaEnabled() ? new PrismaProvisioningStore() : new InMemoryProvisioningStore();
}

export function setProvisioningStore(next: ProvisioningStore | null): void {
  slot.override = next;
  slot.memo = null;
}
