import type { BatchSummary, GameConfig, Ticket } from "./lotto";

export interface GenerateTicketsRequest {
  cfg: GameConfig;
  n: number;
  pastDraws?: number[][] | undefined;
}

export type GenerateTicketsResponse =
  { ok: true; tickets: Ticket[]; summary: BatchSummary } | { ok: false; error: string };
