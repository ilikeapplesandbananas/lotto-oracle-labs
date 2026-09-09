// Cryptographically secure random number generation for SA lottery formats.
// Uses Web Crypto (CSPRNG) with rejection sampling for a provably uniform,
// unbiased distribution. No prediction is possible - draws are independent.

export type GameId = "lotto" | "powerball" | "daily";
export type GameType = "LOTTO" | "POWERBALL" | "DAILY_LOTTO";

/** Official SA National Lottery main-ball matrices. */
export interface GameMatrix {
  name: string;
  poolSize: number;
  drawCount: number;
  hasBonus: boolean;
  bonusPoolSize?: number;
}

export const GAME_CONFIGS: Record<GameType, GameMatrix> = {
  LOTTO: { name: "LOTTO", poolSize: 52, drawCount: 6, hasBonus: true, bonusPoolSize: 52 },
  POWERBALL: { name: "PowerBall", poolSize: 50, drawCount: 5, hasBonus: true, bonusPoolSize: 16 },
  DAILY_LOTTO: { name: "Daily LOTTO", poolSize: 36, drawCount: 5, hasBonus: false },
};

export interface GameConfig extends GameMatrix {
  id: GameId;
  gameType: GameType;
  blurb: string;
  /** Alias of drawCount (existing callers). */
  mainCount: number;
  /** Alias of poolSize (existing callers). */
  mainMax: number;
  bonus?: { label: string; max: number; drawnFromMainPool?: boolean };
  odds: string;
  oddsValue: number;
  /** Typical combinatorial sum band for the main balls (not a prediction). */
  sumMin: number;
  sumMax: number;
  /** Numbers 1..lowMax are the lower band for high/low split. */
  lowMax: number;
  minBandCount: number;
}

function fromMatrix(
  id: GameId,
  gameType: GameType,
  extra: Omit<GameConfig, keyof GameMatrix | "id" | "gameType" | "mainCount" | "mainMax">,
): GameConfig {
  const matrix = GAME_CONFIGS[gameType];
  return {
    ...matrix,
    ...extra,
    id,
    gameType,
    mainCount: matrix.drawCount,
    mainMax: matrix.poolSize,
  };
}

export const GAMES: Record<GameId, GameConfig> = {
  lotto: fromMatrix("lotto", "LOTTO", {
    blurb: "6 numbers from 1–52, plus a Bonus Ball drawn from the same pool.",
    bonus: { label: "Bonus Ball", max: 52, drawnFromMainPool: true },
    odds: "1 in 20,358,520",
    oddsValue: 20358520,
    sumMin: 115,
    sumMax: 203,
    lowMax: 26,
    minBandCount: 2,
  }),
  powerball: fromMatrix("powerball", "POWERBALL", {
    blurb: "5 numbers from 1–50, plus 1 PowerBall from 1–16.",
    bonus: { label: "PowerBall", max: 16 },
    odds: "1 in 33,900,160",
    oddsValue: 33900160,
    sumMin: 92,
    sumMax: 163,
    lowMax: 25,
    minBandCount: 2,
  }),
  daily: fromMatrix("daily", "DAILY_LOTTO", {
    blurb: "5 numbers from 1–36. Match all 5 for the jackpot.",
    odds: "1 in 376,992",
    oddsValue: 376992,
    sumMin: 67,
    sumMax: 118,
    lowMax: 18,
    minBandCount: 2,
  }),
};

const UINT32_MAX = 0xffffffff;
export const MAX_FILTER_ATTEMPTS = 500;
const MAX_BONUS_ATTEMPTS = 64;

export type TicketAcceptFn = (numbers: number[], cfg: GameConfig) => boolean;

function assertPositiveInteger(value: number, name: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
}

/**
 * Unbiased integer in [0, max) using Web Crypto rejection sampling to
 * eliminate modulo bias. Algorithmic uniformity only — not a physical
 * leakage assessment of the platform CSPRNG.
 */
export function secureInt(max: number): number {
  assertPositiveInteger(max, "max");

  const limit = Math.floor(UINT32_MAX / max) * max;
  const buf = new Uint32Array(1);

  let v = 0;
  do {
    crypto.getRandomValues(buf);
    v = buf[0] ?? 0;
  } while (v >= limit);

  return v % max;
}

/**
 * Partial Fisher–Yates shuffle: `count` unique numbers from 1..poolSize.
 */
export function drawUniqueNumbers(poolSize: number, count: number): number[] {
  assertPositiveInteger(poolSize, "poolSize");
  if (!Number.isInteger(count) || count < 0) {
    throw new Error("count must be a non-negative integer");
  }
  if (count > poolSize) {
    throw new Error("Sample count cannot exceed pool size");
  }

  const pool = Array.from({ length: poolSize }, (_, i) => i + 1);
  const result: number[] = [];

  for (let i = 0; i < count; i++) {
    const randomIndex = i + secureInt(poolSize - i);
    const current = pool[i];
    const picked = pool[randomIndex];
    if (current === undefined || picked === undefined) {
      throw new Error("pool index out of range");
    }
    pool[i] = picked;
    pool[randomIndex] = current;
    result.push(picked);
  }

  return result.sort((a, b) => a - b);
}

export interface Filters {
  /** Avoid all-low sets (1–31) to reduce jackpot-sharing with birthday players. */
  reduceSplitRisk: boolean;
  /** Reject 3+ consecutive numbers (ticket-slip line patterns). */
  avoidConsecutive: boolean;
  /** Reject all-odd or all-even mains (extreme parity is combinatorially rare). */
  balanceOddEven: boolean;
  /** Keep the main-ball sum inside the game's typical bell-curve band. */
  sumRange: boolean;
  /** Require both lower- and upper-half numbers (high/low split). */
  highLowSplit: boolean;
}

export const NO_FILTERS: Filters = {
  reduceSplitRisk: false,
  avoidConsecutive: false,
  balanceOddEven: false,
  sumRange: false,
  highLowSplit: false,
};

export const DEFAULT_FILTERS: Filters = {
  reduceSplitRisk: true,
  avoidConsecutive: true,
  balanceOddEven: true,
  sumRange: true,
  highLowSplit: true,
};

/** Structured draw metadata: clean CSPRNG sample vs filter-conditioned accept. */
export interface TicketGenerationResult {
  numbers: number[];
  bonusNumber?: number;
  /** True when the returned main set was accepted by an enabled filter predicate. */
  filtered: boolean;
  /** CSPRNG draws of the main set until accept or attempt cap. */
  filterAttempts: number;
}

export interface Ticket extends TicketGenerationResult {
  main: number[];
  bonus?: number | undefined;
  id: string;
}

export function filtersEnabled(f: Filters): boolean {
  return (
    f.reduceSplitRisk || f.avoidConsecutive || f.balanceOddEven || f.sumRange || f.highLowSplit
  );
}

function hasRun(sorted: number[], runLength: number): boolean {
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    run = sorted[i] === (sorted[i - 1] as number) + 1 ? run + 1 : 1;
    if (run >= runLength) return true;
  }
  return false;
}

export function combinationSum(numbers: number[]): number {
  return numbers.reduce((acc, n) => acc + n, 0);
}

export function passesFilters(main: number[], cfg: GameConfig, f: Filters): boolean {
  const sorted = [...main].sort((a, b) => a - b);
  if (f.reduceSplitRisk) {
    const high = sorted.filter((n) => n > 31).length;
    const minHigh = cfg.poolSize > 36 ? 2 : 1;
    if (high < minHigh) return false;
  }
  if (f.avoidConsecutive && hasRun(sorted, 3)) return false;
  if (f.balanceOddEven) {
    const odd = sorted.filter((n) => n % 2 === 1).length;
    if (odd === 0 || odd === sorted.length) return false;
  }
  if (f.sumRange) {
    const sum = combinationSum(sorted);
    if (sum < cfg.sumMin || sum > cfg.sumMax) return false;
  }
  if (f.highLowSplit) {
    const low = sorted.filter((n) => n <= cfg.lowMax).length;
    const high = sorted.length - low;
    if (low < cfg.minBandCount || high < cfg.minBandCount) return false;
  }
  return true;
}

function drawBonus(cfg: GameConfig, main: number[]): number | undefined {
  if (!cfg.hasBonus) return undefined;
  const bonusCfg = cfg.bonus;
  const bonusMax = bonusCfg?.max ?? cfg.bonusPoolSize;
  if (bonusMax === undefined) return undefined;

  assertPositiveInteger(bonusMax, "bonus max");

  if (bonusCfg?.drawnFromMainPool) {
    if (main.length >= bonusMax) {
      throw new Error("cannot draw a bonus ball from an exhausted main pool");
    }
    for (let attempt = 0; attempt < MAX_BONUS_ATTEMPTS; attempt++) {
      const bonus = secureInt(bonusMax) + 1;
      if (!main.includes(bonus)) return bonus;
    }
    throw new Error("failed to sample a unique bonus ball within the attempt bound");
  }

  return secureInt(bonusMax) + 1;
}

export function generateTicketResult(
  cfg: GameConfig,
  filters: Filters,
  options?: { accept?: TicketAcceptFn },
): TicketGenerationResult {
  assertPositiveInteger(cfg.drawCount, "drawCount");
  assertPositiveInteger(cfg.poolSize, "poolSize");

  const accept = options?.accept ?? ((nums: number[]) => passesFilters(nums, cfg, filters));
  const conditioning = options?.accept !== undefined || filtersEnabled(filters);
  let numbers: number[] = [];
  let filterAttempts = 0;

  // Filters only reshape which uniform sets we accept; each accepted set is
  // still uniformly random within the accepted space.
  const maxAttempts = conditioning ? MAX_FILTER_ATTEMPTS : 1;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    numbers = drawUniqueNumbers(cfg.poolSize, cfg.drawCount);
    filterAttempts = attempt;
    if (!conditioning || accept(numbers, cfg)) break;
  }

  // Cap fallback: last sample is an unconditioned draw, not a filter accept.
  const filterSatisfied = !conditioning || accept(numbers, cfg);
  const bonusNumber = drawBonus(cfg, numbers);

  const result: TicketGenerationResult = {
    numbers,
    filtered: Boolean(conditioning && filterSatisfied),
    filterAttempts,
  };
  if (bonusNumber !== undefined) result.bonusNumber = bonusNumber;
  return result;
}

export function generateTicket(cfg: GameConfig, filters: Filters): Ticket {
  const result = generateTicketResult(cfg, filters);
  return {
    ...result,
    main: result.numbers,
    bonus: result.bonusNumber,
    id: crypto.randomUUID(),
  };
}

export function generateTickets(cfg: GameConfig, filters: Filters, n: number): Ticket[] {
  assertPositiveInteger(n, "n");
  return Array.from({ length: n }, () => generateTicket(cfg, filters));
}

/** Yields to the event loop between tickets when a Worker is unavailable. */
export async function generateTicketsAsync(
  cfg: GameConfig,
  filters: Filters,
  n: number,
  signal?: AbortSignal,
): Promise<Ticket[]> {
  assertPositiveInteger(n, "n");
  const tickets: Ticket[] = [];
  for (let i = 0; i < n; i++) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    tickets.push(generateTicket(cfg, filters));
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
  }
  return tickets;
}
