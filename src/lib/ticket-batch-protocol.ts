import type { Filters, GameConfig, Ticket } from "./lotto";

export interface GenerateTicketsRequest {
  cfg: GameConfig;
  filters: Filters;
  n: number;
}

export type GenerateTicketsResponse =
  | { ok: true; tickets: Ticket[] }
  | { ok: false; error: string };
