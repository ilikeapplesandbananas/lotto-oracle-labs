// Cryptographically secure random number generation for SA lottery formats.
// Uses Web Crypto (CSPRNG) with rejection sampling for a provably uniform,
// unbiased distribution. No prediction is possible - draws are independent.

export type GameId = "lotto" | "powerball" | "daily";

export interface GameConfig {
  id: GameId;
  name: string;
  blurb: string;
  mainCount: number;
  mainMax: number;
  bonus?: { label: string; max: number; drawnFromMainPool?: boolean };
  odds: string;
  oddsValue: number;
}

export const GAMES: Record<GameId, GameConfig> = {
  lotto: {
    id: "lotto",
    name: "LOTTO / Plus 1 / Plus 2",
    blurb: "6 numbers from 1–52, plus a Bonus Ball drawn from the same pool.",
    mainCount: 6,
    mainMax: 52,
    bonus: { label: "Bonus Ball", max: 52, drawnFromMainPool: true },
    odds: "1 in 20,358,520",
    oddsValue: 20358520,
  },
  powerball: {
    id: "powerball",
    name: "PowerBall / PowerBall Plus",
    blurb: "5 numbers from 1–50, plus 1 PowerBall from 1–16.",
    mainCount: 5,
    mainMax: 50,
    bonus: { label: "PowerBall", max: 16 },
    odds: "1 in 33,900,160",
    oddsValue: 33900160,
  },
  daily: {
    id: "daily",
    name: "Daily LOTTO",
    blurb: "5 numbers from 1–36. Match all 5 for the jackpot.",
    mainCount: 5,
    mainMax: 36,
    odds: "1 in 376,992",
    oddsValue: 376992,
  },
};

/** Unbiased integer in [0, max) using rejection sampling over Crypto RNG. */
function secureInt(max: number): number {
  if (max <= 0) throw new Error("max must be positive");
  const limit = Math.floor(0xffffffff / max) * max;
  const buf = new Uint32Array(1);
  let v = 0;
  do {
    crypto.getRandomValues(buf);
    v = buf[0] ?? 0;
  } while (v >= limit);
  return v % max;
}

/** Fisher–Yates partial shuffle draw: models a fair ball machine. */
function drawWithoutReplacement(count: number, max: number): number[] {
  const pool = Array.from({ length: max }, (_, i) => i + 1);
  for (let i = 0; i < count; i++) {
    const j = i + secureInt(max - i);
    const a = pool[i] as number;
    pool[i] = pool[j] as number;
    pool[j] = a;
  }
  return pool.slice(0, count);
}

export interface Filters {
  /** Avoid all-low sets (1–31) to reduce jackpot-sharing with birthday players. */
  reduceSplitRisk: boolean;
  /** Reject 3+ consecutive numbers (ticket-slip line patterns). */
  avoidConsecutive: boolean;
  /** Reject sets where every number shares the same parity. */
  balanceOddEven: boolean;
}

export interface Ticket {
  main: number[];
  bonus?: number | undefined;
  id: string;
}

function hasRun(sorted: number[], runLength: number): boolean {
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    run = sorted[i] === (sorted[i - 1] as number) + 1 ? run + 1 : 1;
    if (run >= runLength) return true;
  }
  return false;
}

function passes(main: number[], cfg: GameConfig, f: Filters): boolean {
  const sorted = [...main].sort((a, b) => a - b);
  if (f.reduceSplitRisk) {
    const high = sorted.filter((n) => n > 31).length;
    const minHigh = cfg.mainMax > 36 ? 2 : 1;
    if (high < minHigh) return false;
  }
  if (f.avoidConsecutive && hasRun(sorted, 3)) return false;
  if (f.balanceOddEven) {
    const odd = sorted.filter((n) => n % 2 === 1).length;
    if (odd === 0 || odd === sorted.length) return false;
  }
  return true;
}

export function generateTicket(cfg: GameConfig, filters: Filters): Ticket {
  let main: number[] = [];
  // Filters only reshape which uniform sets we accept; each accepted set is
  // still uniformly random within the accepted space.
  for (let attempt = 0; attempt < 500; attempt++) {
    main = drawWithoutReplacement(cfg.mainCount, cfg.mainMax);
    if (passes(main, cfg, filters)) break;
  }
  main.sort((a, b) => a - b);

  let bonus: number | undefined;
  if (cfg.bonus) {
    const bonusCfg = cfg.bonus;
    if (bonusCfg.drawnFromMainPool) {
      do {
        bonus = secureInt(bonusCfg.max) + 1;
      } while (main.includes(bonus));
    } else {
      bonus = secureInt(bonusCfg.max) + 1;
    }
  }

  return { main, bonus, id: crypto.randomUUID() };
}

export function generateTickets(cfg: GameConfig, filters: Filters, n: number): Ticket[] {
  return Array.from({ length: n }, () => generateTicket(cfg, filters));
}
