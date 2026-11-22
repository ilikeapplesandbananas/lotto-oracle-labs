/// <reference lib="webworker" />

import { generateSmartBatch } from "./lotto";
import type { GenerateTicketsRequest, GenerateTicketsResponse } from "./ticket-batch-protocol";

self.onmessage = (event: MessageEvent<GenerateTicketsRequest>) => {
  const { cfg, n, pastDraws } = event.data;
  try {
    const { tickets, summary } = generateSmartBatch(cfg, n, { pastDraws });
    const response: GenerateTicketsResponse = { ok: true, tickets, summary };
    self.postMessage(response);
  } catch (err) {
    const response: GenerateTicketsResponse = {
      ok: false,
      error: err instanceof Error ? err.message : "ticket generation failed",
    };
    self.postMessage(response);
  }
};
