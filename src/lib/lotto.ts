// Cryptographically secure Smart Pick Engine for South African National Lottery games.
// Uses Web Crypto (CSPRNG) with rejection sampling for provably unbiased candidates,
// combined with research-backed anti-split scoring (Henze, Ziemba) and multi-line
// combinatorial coverage optimization. Draws remain independent; this engine optimizes
// jackpot-split avoidance and multi-ticket pool coverage.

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
  /** Standard board price in South African Rand (ZAR). */
  priceZar: number;
  /** Official draw days in South Africa. */
  drawDays: string;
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
    blurb: "6 numbers from 1–52 + Bonus Ball",
    bonus: { label: "Bonus", max: 52, drawnFromMainPool: true },
    odds: "1 in 20,358,520",
    oddsValue: 20358520,
    priceZar: 5,
    drawDays: "Wed & Sat · closes 20:40",
    sumMin: 115,
    sumMax: 203,
    lowMax: 26,
    minBandCount: 2,
  }),
  powerball: fromMatrix("powerball", "POWERBALL", {
    blurb: "5 numbers from 1–50 + PowerBall 1–16",
    bonus: { label: "PowerBall", max: 16 },
    odds: "1 in 33,900,160",
    oddsValue: 33900160,
    priceZar: 10,
    drawDays: "Tue & Fri · closes 20:40",
    sumMin: 92,
    sumMax: 163,
    lowMax: 25,
    minBandCount: 2,
  }),
  daily: fromMatrix("daily", "DAILY_LOTTO", {
    blurb: "5 numbers from 1–36 · Daily rolldown",
    odds: "1 in 376,992",
    oddsValue: 376992,
    priceZar: 3,
    drawDays: "Daily · closes 20:40",
    sumMin: 67,
    sumMax: 118,
    lowMax: 18,
    minBandCount: 2,
  }),
};

const UINT32_MAX = 0xffffffff;
export const MAX_FILTER_ATTEMPTS = 500;
const MAX_BONUS_ATTEMPTS = 64;
const SMART_CANDIDATES_PER_LINE = 72;

// Empirically over-selected "lucky" numbers (Henze 1997; Ziemba & MacLean).
const SALIENT_NUMBERS = new Set([3, 7, 11, 13, 21]);

export type TicketAcceptFn = (numbers: number[], cfg: GameConfig) => boolean;

function assertPositiveInteger(value: number, name: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
}

/**
 * Unbiased integer in [0, max) using Web Crypto rejection sampling to
 * eliminate modulo bias.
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

export interface TicketScore {
  /** Overall Smart Strength score (0–100). */
  overall: number;
  /** Resistance to jackpot-splitting against common human picks (0–100). */
  antiSplit: number;
  /** Combinatorial balance: sum centrality, parity, high/low, decade spread (0–100). */
  balance: number;
  /** Absence of sequences, playslip geometry, ending clusters, and draw echoes (0–100). */
  patternFree: number;
  /** Sum of main balls. */
  sum: number;
  /** Count of numbers above 31 (outside calendar/birthday bias). */
  aboveCalendar: number;
  /** Short human-readable strengths for UI display. */
  highlights: string[];
}

export interface BatchSummary {
  avgStrength: number;
  uniqueNumbersCovered: number;
  poolSize: number;
  coveragePercent: number;
  maxOverlap: number;
  estimatedCostZar: number;
  candidatesEvaluated: number;
  pastDrawsChecked: number;
}

/** Structured draw metadata: clean CSPRNG sample vs smart/filter-conditioned accept. */
export interface TicketGenerationResult {
  numbers: number[];
  bonusNumber?: number;
  /** True when the returned main set was accepted by an enabled filter or smart optimizer. */
  filtered: boolean;
  /** CSPRNG draws evaluated to produce this ticket. */
  filterAttempts: number;
  /** Detailed mathematical analysis of the ticket. */
  score?: TicketScore;
}

export interface Ticket extends TicketGenerationResult {
  main: number[];
  bonus?: number | undefined;
  id: string;
}

export interface SmartBatchResult {
  tickets: Ticket[];
  summary: BatchSummary;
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

function countConsecutivePairs(sorted: number[]): number {
  let pairs = 0;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === (sorted[i - 1] as number) + 1) pairs++;
  }
  return pairs;
}

/**
 * Longest arithmetic progression length inside a sorted set of integers
 * (step >= 2, since step === 1 is consecutive runs).
 */
export function longestArithmeticProgression(sorted: number[]): { length: number; step: number } {
  const set = new Set(sorted);
  let bestLen = 1;
  let bestStep = 0;

  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i] as number;
      const b = sorted[j] as number;
      const step = b - a;
      if (step < 2) continue;

      let len = 2;
      let next = b + step;
      while (set.has(next)) {
        len++;
        next += step;
      }
      if (len > bestLen) {
        bestLen = len;
        bestStep = step;
      }
    }
  }

  return { length: bestLen, step: bestStep };
}

/**
 * Detects playslip grid collinearity (rows, columns, and diagonals) across
 * standard 7-column and 10-column lottery playslip layouts.
 */
export function maxPlayslipAlignment(sorted: number[]): number {
  const widths = [7, 10];
  let worst = 1;

  for (const cols of widths) {
    const rows = new Map<number, number>();
    const colCounts = new Map<number, number>();
    const diagMain = new Map<number, number>();
    const diagAnti = new Map<number, number>();

    for (const n of sorted) {
      const idx = n - 1;
      const r = Math.floor(idx / cols);
      const c = idx % cols;

      const rCount = (rows.get(r) ?? 0) + 1;
      const cCount = (colCounts.get(c) ?? 0) + 1;
      const d1Count = (diagMain.get(r - c) ?? 0) + 1;
      const d2Count = (diagAnti.get(r + c) ?? 0) + 1;

      rows.set(r, rCount);
      colCounts.set(c, cCount);
      diagMain.set(r - c, d1Count);
      diagAnti.set(r + c, d2Count);

      worst = Math.max(worst, rCount, cCount, d1Count, d2Count);
    }
  }

  return worst;
}

export function combinationSum(numbers: number[]): number {
  return numbers.reduce((acc, n) => acc + n, 0);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Computes exact hypergeometric mean and standard deviation for the sum of
 * `k` distinct numbers drawn uniformly from `1..N`.
 */
function sumDistribution(poolSize: number, drawCount: number): { mean: number; stdDev: number } {
  const mean = (drawCount * (poolSize + 1)) / 2;
  const variance = (drawCount * (poolSize + 1) * (poolSize - drawCount)) / 12;
  return { mean, stdDev: Math.sqrt(variance) };
}

/**
 * Research-backed multi-factor ticket scorer (0–100).
 * Evaluates game-theoretic jackpot-split resistance, playslip/sequence pattern
 * avoidance, past-draw echo avoidance, and combinatorial balance.
 */
export function scoreTicket(
  main: number[],
  cfg: GameConfig,
  bonus?: number,
  pastDraws: number[][] = [],
): TicketScore {
  const sorted = [...main].sort((a, b) => a - b);
  const k = sorted.length;
  const sum = combinationSum(sorted);

  // --- 1. Anti-Split Score (Henze & Ziemba calendar + salience bias) ---
  const monthsCount = sorted.filter((n) => n <= 12).length;
  const daysOnlyCount = sorted.filter((n) => n >= 13 && n <= 31).length;
  const aboveCalendar = sorted.filter((n) => n > 31).length;
  const salientCount = sorted.filter((n) => SALIENT_NUMBERS.has(n)).length;
  const mult5Count = sorted.filter((n) => n % 5 === 0).length;
  const mult7Count = sorted.filter((n) => n % 7 === 0).length;

  let antiSplit = 100;

  if (cfg.poolSize > 36) {
    // LOTTO (52) & PowerBall (50): ~38-40% of pool is > 31.
    // Optimal anti-split target: at least 2-3 numbers > 31 and <= 1 month number.
    if (aboveCalendar === 0) antiSplit -= 48;
    else if (aboveCalendar === 1) antiSplit -= 24;
    else if (aboveCalendar === 2) antiSplit -= 5;

    if (monthsCount >= 3) antiSplit -= 22;
    else if (monthsCount === 2) antiSplit -= 8;

    if (monthsCount + daysOnlyCount === k) antiSplit -= 12;
  } else {
    // Daily LOTTO (1-36): only 5 numbers are > 31 (13.9% of pool).
    if (aboveCalendar === 0) antiSplit -= 24;
    if (monthsCount >= 3) antiSplit -= 26;
    else if (monthsCount === 2) antiSplit -= 8;
  }

  if (salientCount >= 3) antiSplit -= 18;
  else if (salientCount === 2) antiSplit -= 6;

  if (mult5Count >= 3) antiSplit -= 22;
  if (mult7Count >= 3) antiSplit -= 18;

  // Separate PowerBall (1-16): 13-16 lie above calendar months (1-12).
  if (bonus !== undefined && cfg.bonus && !cfg.bonus.drawnFromMainPool) {
    if (bonus === 7) antiSplit -= 8;
    else if (bonus <= 12) antiSplit -= 3;
    else antiSplit += 4;
  }

  antiSplit = clamp(Math.round(antiSplit), 0, 100);

  // --- 2. Pattern-Free Score (sequences, playslip lines, ending digits, past echoes) ---
  let patternFree = 100;

  if (hasRun(sorted, 3)) patternFree -= 45;
  else {
    const consecPairs = countConsecutivePairs(sorted);
    if (consecPairs >= 2) patternFree -= 14;
  }

  const ap = longestArithmeticProgression(sorted);
  if (ap.length >= 4) patternFree -= 50;
  else if (ap.length === 3) {
    // Multiples like 5-10-15 or 7-14-21 are especially popular.
    patternFree -= ap.step === 5 || ap.step === 7 || ap.step === 10 ? 22 : 10;
  }

  // Last-digit clustering (e.g., 7, 17, 27).
  const lastDigits = new Map<number, number>();
  let maxLastDigit = 1;
  for (const n of sorted) {
    const d = n % 10;
    const c = (lastDigits.get(d) ?? 0) + 1;
    lastDigits.set(d, c);
    if (c > maxLastDigit) maxLastDigit = c;
  }
  if (maxLastDigit >= 4) patternFree -= 35;
  else if (maxLastDigit === 3) patternFree -= 18;

  // Playslip grid alignment (rows, columns, diagonals).
  const alignment = maxPlayslipAlignment(sorted);
  if (alignment >= 4) patternFree -= 34;
  else if (alignment === 3) patternFree -= 12;

  // Past-draw echo penalty (players frequently replay recent winners).
  if (pastDraws.length > 0) {
    const ticketSet = new Set(sorted);
    let maxPastMatch = 0;
    let recentMatch = 0;
    for (let i = 0; i < pastDraws.length; i++) {
      const draw = pastDraws[i] ?? [];
      let matches = 0;
      for (const n of draw) {
        if (ticketSet.has(n)) matches++;
      }
      if (i === 0) recentMatch = matches;
      if (matches > maxPastMatch) maxPastMatch = matches;
    }
    if (maxPastMatch >= k - 1) patternFree -= 55;
    else if (maxPastMatch >= Math.max(4, k - 2)) patternFree -= 28;
    if (recentMatch >= 3) patternFree -= 20;
  }

  patternFree = clamp(Math.round(patternFree), 0, 100);

  // --- 3. Combinatorial Balance Score (hypergeometric centrality + spread) ---
  let balance = 100;

  const { mean, stdDev } = sumDistribution(cfg.poolSize, k);
  const z = Math.abs(sum - mean) / Math.max(1, stdDev);
  if (z > 1.8) balance -= 34;
  else if (z > 1.25) balance -= 18;
  else if (z > 0.85) balance -= 6;

  // Odd/even parity
  const oddCount = sorted.filter((n) => n % 2 === 1).length;
  const evenCount = k - oddCount;
  if (oddCount === 0 || evenCount === 0) balance -= 36;
  else if (Math.abs(oddCount - evenCount) >= k - 2) balance -= 14;

  // High/low split
  const lowCount = sorted.filter((n) => n <= cfg.lowMax).length;
  const highCount = k - lowCount;
  if (lowCount === 0 || highCount === 0) balance -= 32;
  else if (lowCount < cfg.minBandCount || highCount < cfg.minBandCount) balance -= 14;

  // Decade dispersion
  const decades = new Map<number, number>();
  let maxPerDecade = 1;
  for (const n of sorted) {
    const dec = Math.floor((n - 1) / 10);
    const c = (decades.get(dec) ?? 0) + 1;
    decades.set(dec, c);
    if (c > maxPerDecade) maxPerDecade = c;
  }
  if (maxPerDecade >= 4) balance -= 26;
  else if (decades.size <= 2) balance -= 20;

  balance = clamp(Math.round(balance), 0, 100);

  // Weighted composite strength score
  const overall = clamp(Math.round(antiSplit * 0.45 + patternFree * 0.3 + balance * 0.25), 0, 100);

  const highlights: string[] = [];
  if (antiSplit >= 85) highlights.push("Low split risk");
  if (patternFree >= 90) highlights.push("No slip patterns");
  if (balance >= 85) highlights.push("Balanced spread");
  if (aboveCalendar >= 2) highlights.push(`${aboveCalendar} above 31`);

  return {
    overall,
    antiSplit,
    balance,
    patternFree,
    sum,
    aboveCalendar,
    highlights: highlights.slice(0, 3),
  };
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

  const maxAttempts = conditioning ? MAX_FILTER_ATTEMPTS : 1;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    numbers = drawUniqueNumbers(cfg.poolSize, cfg.drawCount);
    filterAttempts = attempt;
    if (!conditioning || accept(numbers, cfg)) break;
  }

  const filterSatisfied = !conditioning || accept(numbers, cfg);
  const bonusNumber = drawBonus(cfg, numbers);

  const result: TicketGenerationResult = {
    numbers,
    filtered: Boolean(conditioning && filterSatisfied),
    filterAttempts,
    score: scoreTicket(numbers, cfg, bonusNumber),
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

function pairKey(a: number, b: number): number {
  return a < b ? a * 100 + b : b * 100 + a;
}

/**
 * Generates an optimized multi-line batch using Web Crypto CSPRNG candidate pools,
 * research-backed anti-split + balance scoring, and greedy covering-design diversity
 * to maximize unique pool coverage and minimize redundant pair overlap across lines.
 */
export function generateSmartBatch(
  cfg: GameConfig,
  n: number,
  options?: { pastDraws?: number[][] | undefined; candidatesPerLine?: number | undefined },
): SmartBatchResult {
  assertPositiveInteger(n, "n");
  assertPositiveInteger(cfg.drawCount, "drawCount");
  assertPositiveInteger(cfg.poolSize, "poolSize");

  const pastDraws = options?.pastDraws ?? [];
  const candidatesPerLine = options?.candidatesPerLine ?? SMART_CANDIDATES_PER_LINE;

  const tickets: Ticket[] = [];
  const numberCounts = new Map<number, number>();
  const usedPairs = new Set<number>();
  const usedBonuses = new Map<number, number>();
  const selectedSets: Set<number>[] = [];

  for (let line = 0; line < n; line++) {
    type Candidate = {
      main: number[];
      bonus: number | undefined;
      score: TicketScore;
      objective: number;
    };

    const candidates: Candidate[] = [];

    for (let c = 0; c < candidatesPerLine; c++) {
      const main = drawUniqueNumbers(cfg.poolSize, cfg.drawCount);
      const bonus = drawBonus(cfg, main);
      const score = scoreTicket(main, cfg, bonus, pastDraws);

      let portfolioAdjustment = 0;

      if (line > 0) {
        // 1. Reward covering unseen numbers & balancing pool frequency
        let unseenCount = 0;
        let reusePenalty = 0;
        for (const num of main) {
          const prev = numberCounts.get(num) ?? 0;
          if (prev === 0) unseenCount++;
          else reusePenalty += prev * 4.5;
        }
        portfolioAdjustment += (unseenCount / cfg.drawCount) * 26 - reusePenalty;

        // 2. Penalize duplicate pairs across the batch (covering-design diversity)
        let dupPairs = 0;
        for (let i = 0; i < main.length; i++) {
          for (let j = i + 1; j < main.length; j++) {
            if (usedPairs.has(pairKey(main[i] as number, main[j] as number))) {
              dupPairs++;
            }
          }
        }
        portfolioAdjustment -= dupPairs * 9;

        // 3. Penalize heavy single-ticket overlap with any prior line
        let maxLineOverlap = 0;
        for (const prevSet of selectedSets) {
          let overlap = 0;
          for (const num of main) {
            if (prevSet.has(num)) overlap++;
          }
          if (overlap > maxLineOverlap) maxLineOverlap = overlap;
        }
        if (maxLineOverlap >= 3) portfolioAdjustment -= (maxLineOverlap - 2) * 22;

        // 4. Diversify Bonus / PowerBall selections across lines
        if (bonus !== undefined) {
          const bonusSeen = usedBonuses.get(bonus) ?? 0;
          if (bonusSeen === 0) portfolioAdjustment += 5;
          else portfolioAdjustment -= bonusSeen * 6;
        }
      }

      candidates.push({
        main,
        bonus,
        score,
        objective: score.overall + portfolioAdjustment,
      });
    }

    candidates.sort((a, b) => b.objective - a.objective);
    const bestObjective = candidates[0]?.objective ?? 0;

    // CSPRNG tie-break among near-optimal elites (within 2.5 pts) so repeated runs stay fresh.
    const elites = candidates.filter((c) => c.objective >= bestObjective - 2.5).slice(0, 4);
    const chosen = elites[secureInt(elites.length)] ?? candidates[0]!;

    // Update portfolio state
    const chosenSet = new Set(chosen.main);
    selectedSets.push(chosenSet);
    for (const num of chosen.main) {
      numberCounts.set(num, (numberCounts.get(num) ?? 0) + 1);
    }
    for (let i = 0; i < chosen.main.length; i++) {
      for (let j = i + 1; j < chosen.main.length; j++) {
        usedPairs.add(pairKey(chosen.main[i] as number, chosen.main[j] as number));
      }
    }
    if (chosen.bonus !== undefined) {
      usedBonuses.set(chosen.bonus, (usedBonuses.get(chosen.bonus) ?? 0) + 1);
    }

    const ticket: Ticket = {
      id: crypto.randomUUID(),
      numbers: chosen.main,
      main: chosen.main,
      filtered: true,
      filterAttempts: candidatesPerLine,
      score: chosen.score,
    };
    if (chosen.bonus !== undefined) {
      ticket.bonus = chosen.bonus;
      ticket.bonusNumber = chosen.bonus;
    }
    tickets.push(ticket);
  }

  // Compute batch-level telemetry
  let maxOverlap = 0;
  for (let i = 0; i < selectedSets.length; i++) {
    for (let j = i + 1; j < selectedSets.length; j++) {
      let overlap = 0;
      for (const num of selectedSets[i]!) {
        if (selectedSets[j]!.has(num)) overlap++;
      }
      if (overlap > maxOverlap) maxOverlap = overlap;
    }
  }

  const avgStrength = Math.round(
    tickets.reduce((acc, t) => acc + (t.score?.overall ?? 0), 0) / tickets.length,
  );
  const uniqueNumbersCovered = numberCounts.size;

  const summary: BatchSummary = {
    avgStrength,
    uniqueNumbersCovered,
    poolSize: cfg.poolSize,
    coveragePercent: Math.round((uniqueNumbersCovered / cfg.poolSize) * 100),
    maxOverlap,
    estimatedCostZar: n * cfg.priceZar,
    candidatesEvaluated: n * candidatesPerLine,
    pastDrawsChecked: pastDraws.length,
  };

  return { tickets, summary };
}

/** Yields to the event loop when a Worker is unavailable. */
export async function generateSmartBatchAsync(
  cfg: GameConfig,
  n: number,
  options?: {
    pastDraws?: number[][] | undefined;
    candidatesPerLine?: number | undefined;
    signal?: AbortSignal | undefined;
  },
): Promise<SmartBatchResult> {
  if (options?.signal?.aborted) throw new DOMException("Aborted", "AbortError");
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
  if (options?.signal?.aborted) throw new DOMException("Aborted", "AbortError");
  return generateSmartBatch(cfg, n, {
    pastDraws: options?.pastDraws,
    candidatesPerLine: options?.candidatesPerLine,
  });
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
