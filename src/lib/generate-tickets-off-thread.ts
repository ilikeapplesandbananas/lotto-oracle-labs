import { generateSmartBatchAsync, type GameConfig, type SmartBatchResult } from "./lotto";
import type { GenerateTicketsRequest, GenerateTicketsResponse } from "./ticket-batch-protocol";

/**
 * Run Smart Pick Engine batch optimization off the UI thread.
 * Falls back to async main-thread execution if Workers are unavailable.
 */
export function generateSmartBatchOffThread(
  cfg: GameConfig,
  n: number,
  options?: { pastDraws?: number[][] | undefined; signal?: AbortSignal | undefined },
): Promise<SmartBatchResult> {
  const signal = options?.signal;
  const pastDraws = options?.pastDraws;

  if (typeof Worker === "undefined") {
    return generateSmartBatchAsync(cfg, n, { pastDraws, signal });
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const worker = new Worker(new URL("./lotto.worker.ts", import.meta.url), { type: "module" });

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", onAbort);
      worker.terminate();
      fn();
    };

    const onAbort = () => {
      finish(() => reject(new DOMException("Aborted", "AbortError")));
    };

    signal?.addEventListener("abort", onAbort, { once: true });

    worker.onmessage = (event: MessageEvent<GenerateTicketsResponse>) => {
      const data = event.data;
      if (data.ok) finish(() => resolve({ tickets: data.tickets, summary: data.summary }));
      else finish(() => reject(new Error(data.error)));
    };

    worker.onerror = () => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", onAbort);
      worker.terminate();
      generateSmartBatchAsync(cfg, n, { pastDraws, signal }).then(resolve, reject);
    };

    const request: GenerateTicketsRequest = { cfg, n, pastDraws };
    worker.postMessage(request);
  });
}
