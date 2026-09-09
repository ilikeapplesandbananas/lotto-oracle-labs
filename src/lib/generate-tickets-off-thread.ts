import {
  generateTicketsAsync,
  type Filters,
  type GameConfig,
  type Ticket,
} from "./lotto";
import type { GenerateTicketsRequest, GenerateTicketsResponse } from "./ticket-batch-protocol";

/**
 * Run CSPRNG batch sampling off the UI thread. Falls back to yielding between
 * tickets if Workers are unavailable (tests, restricted iframes).
 */
export function generateTicketsOffThread(
  cfg: GameConfig,
  filters: Filters,
  n: number,
  signal?: AbortSignal,
): Promise<Ticket[]> {
  if (typeof Worker === "undefined") {
    return generateTicketsAsync(cfg, filters, n, signal);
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
      if (data.ok) finish(() => resolve(data.tickets));
      else finish(() => reject(new Error(data.error)));
    };

    worker.onerror = () => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", onAbort);
      worker.terminate();
      generateTicketsAsync(cfg, filters, n, signal).then(resolve, reject);
    };

    const request: GenerateTicketsRequest = { cfg, filters, n };
    worker.postMessage(request);
  });
}
