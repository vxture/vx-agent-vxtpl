import type { OperationsDiagnosticsSnapshot } from "@vxturestudio/app-framework/contracts";

export class OperationsObservationError extends Error {}

export async function readOperationsObservations(signal: AbortSignal, check?: string): Promise<OperationsDiagnosticsSnapshot> {
  const endpoint = check ? `/api/operations/integration?check=${encodeURIComponent(check)}` : "/api/operations/integration";
  const response = await fetch(endpoint, { cache: "no-store", signal });
  if (!response.ok) {
    throw new OperationsObservationError(response.status === 403 ? "当前账号没有平台接入读取权限。"
      : response.status === 409 ? "运营会话或授权范围已变化，请重新预检。"
      : "当前运营授权或接入范围暂不可核验，请重新读取。");
  }
  const snapshot: OperationsDiagnosticsSnapshot = await response.json();
  signal.throwIfAborted();
  if (snapshot?.schemaVersion !== 1 || !snapshot.scopeKey || !Number.isSafeInteger(snapshot.generation) ||
      !Array.isArray(snapshot.observations)) {
    throw new OperationsObservationError("接入状态响应无效，请重新预检。");
  }
  return snapshot;
}
