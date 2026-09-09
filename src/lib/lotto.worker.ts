/// <reference lib="webworker" />

import { generateTickets } from "./lotto";
import type { GenerateTicketsRequest, GenerateTicketsResponse } from "./ticket-batch-protocol";

self.onmessage = (event: MessageEvent<GenerateTicketsRequest>) => {
  const { cfg, filters, n } = event.data;
  try {
    const tickets = generateTickets(cfg, filters, n);
    const response: GenerateTicketsResponse = { ok: true, tickets };
    self.postMessage(response);
  } catch (err) {
    const response: GenerateTicketsResponse = {
      ok: false,
      error: err instanceof Error ? err.message : "ticket generation failed",
    };
    self.postMessage(response);
  }
};
