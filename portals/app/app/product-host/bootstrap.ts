import type { ProductPlane, ProductRegistrationSource } from "./registration";
import type { createProductPlaneHost } from "./plane-host";

type StartupResult = "ready" | "unconfigured" | "unavailable";

/** Reattempt only host startup. Requests continue to use the normal access guard. */
export function createRecoveringStartup(
  initialize: () => Promise<StartupResult>,
  schedule: (retry: () => void) => void = retry => { setTimeout(retry, 15000).unref(); },
) {
  let current: Promise<boolean> | undefined;
  async function attempt(): Promise<boolean> {
    const result = await initialize().catch(() => "unavailable" as const);
    if (result === "unavailable") schedule(() => { current = attempt(); });
    return result === "ready";
  }
  return () => current ??= attempt();
}

/** Product startup lifecycle. The trusted factory is compiled against approved FW packages. */
export function createProductBootstrap(input: {
  readonly source: ProductRegistrationSource;
  readonly host: ReturnType<typeof createProductPlaneHost>;
  readonly selected: () => readonly ProductPlane[];
  readonly install: (planes: readonly ProductPlane[]) => Promise<{ dispose(): void }>;
}) {
  let phase: "idle" | "starting" | "ready" | "unavailable" | "disposed" = "idle";
  let pending: Promise<boolean> | undefined, runtime: { dispose(): void } | undefined, epoch = 0;
  let selected: readonly ProductPlane[] = [];
  const disposeRuntime = () => { const previous = runtime; runtime = undefined; previous?.dispose(); };
  return Object.freeze({
    status: () => phase,
    start(): Promise<boolean> {
      if (phase === "disposed") return Promise.resolve(false);
      if (pending) return pending;
      if (phase === "ready") {
        if (selected.every(plane => input.host.ready(plane)) && JSON.stringify(selected) === JSON.stringify(input.selected())) return Promise.resolve(true);
        disposeRuntime(); phase = "unavailable"; return Promise.resolve(false);
      }
      const attempt = ++epoch;
      phase = "starting";
      pending = Promise.resolve().then(async () => {
        let installed: { dispose(): void } | undefined;
        try {
          const planes = Object.freeze([...input.selected()]);
          if (!planes.length || new Set(planes).size !== planes.length || planes.some(plane => !["customer", "workforce"].includes(plane))) throw Error();
          const registrations = planes.map(plane => { const read = input.source.read(plane); if (read.status !== "ready") throw Error(); return read.registration; });
          installed = await input.install(planes);
          if (attempt !== epoch || registrations.some(reg => !input.source.current(reg)) || planes.some(plane => !input.host.ready(plane))) throw Error();
          runtime = installed; installed = undefined; selected = planes; phase = "ready"; return true;
        } catch {
          installed?.dispose(); disposeRuntime(); if (attempt === epoch) phase = "unavailable"; return false;
        } finally { pending = undefined; }
      });
      return pending;
    },
    /** Explicit host restart only. Never retry an in-flight business request. */
    reset() { if (phase === "disposed") return; epoch++; disposeRuntime(); phase = "idle"; },
    dispose() { epoch++; disposeRuntime(); phase = "disposed"; },
  });
}
