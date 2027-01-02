type LoginPhase = "state-write" | "state-read" | "code-exchange" | "id-verify" | "access-verify" | "session-write";

/** Emit only stage names and rounded durations for this response. */
export function loginServerTiming() {
  return responseServerTiming<LoginPhase>("vxtpl-auth");
}

export function responseServerTiming<Phase extends string>(name: string) {
  const started = performance.now();
  const entries: string[] = [];
  return {
    async measure<T>(phase: Phase, run: () => Promise<T>): Promise<T> {
      const start = performance.now();
      try {
        return await run();
      } finally {
        entries.push(phase + ";dur=" + Math.round(performance.now() - start));
      }
    },
    apply(response: Response): void {
      const total = name + ";dur=" + Math.round(performance.now() - started);
      response.headers.append("Server-Timing", [...entries, total].join(", "));
    },
  };
}
