import { describe, expect, it } from "vitest";

import {
  combinationSum,
  DEFAULT_FILTERS,
  drawUniqueNumbers,
  GAME_CONFIGS,
  generateSmartBatch,
  generateTicketResult,
  generateTicketsAsync,
  GAMES,
  longestArithmeticProgression,
  MAX_FILTER_ATTEMPTS,
  maxPlayslipAlignment,
  NO_FILTERS,
  passesFilters,
  scoreTicket,
  secureInt,
} from "./lotto";

describe("game matrices", () => {
  it("matches official SA National Lottery pool sizes and ticket prices", () => {
    expect(GAME_CONFIGS.LOTTO).toMatchObject({
      poolSize: 52,
      drawCount: 6,
      hasBonus: true,
      bonusPoolSize: 52,
    });
    expect(GAME_CONFIGS.POWERBALL).toMatchObject({
      poolSize: 50,
      drawCount: 5,
      hasBonus: true,
      bonusPoolSize: 16,
    });
    expect(GAME_CONFIGS.DAILY_LOTTO).toMatchObject({
      poolSize: 36,
      drawCount: 5,
      hasBonus: false,
    });
    expect(GAMES.lotto.mainCount).toBe(GAMES.lotto.drawCount);
    expect(GAMES.lotto.priceZar).toBe(5);
    expect(GAMES.powerball.priceZar).toBe(10);
    expect(GAMES.daily.priceZar).toBe(3);
    expect(GAMES.daily.hasBonus).toBe(false);
  });
});

describe("secureInt", () => {
  it("returns values in [0, max)", () => {
    for (let i = 0; i < 32; i++) {
      const v = secureInt(52);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(52);
      expect(Number.isInteger(v)).toBe(true);
    }
  });

  it("rejects non-positive or non-integer max", () => {
    expect(() => secureInt(0)).toThrow(/positive integer/);
    expect(() => secureInt(-1)).toThrow(/positive integer/);
    expect(() => secureInt(1.5)).toThrow(/positive integer/);
  });
});

describe("drawUniqueNumbers", () => {
  it("returns a sorted unique sample from 1..poolSize", () => {
    const nums = drawUniqueNumbers(52, 6);
    expect(nums).toHaveLength(6);
    expect(new Set(nums).size).toBe(6);
    expect([...nums].sort((a, b) => a - b)).toEqual(nums);
    for (const n of nums) {
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(52);
    }
  });

  it("rejects a sample larger than the pool", () => {
    expect(() => drawUniqueNumbers(5, 6)).toThrow(/exceed pool size/);
  });
});

describe("CSPRNG generator limits", () => {
  it("emits an unconditioned sample when no filters are enabled", () => {
    const result = generateTicketResult(GAMES.lotto, NO_FILTERS);
    expect(result.filtered).toBe(false);
    expect(result.filterAttempts).toBe(1);
    expect(result.numbers).toHaveLength(6);
    expect(result.bonusNumber).toBeDefined();
  });

  it("marks a filter accept as conditioned", () => {
    const result = generateTicketResult(GAMES.lotto, DEFAULT_FILTERS);
    expect(result.filtered).toBe(true);
    expect(result.filterAttempts).toBeGreaterThanOrEqual(1);
    expect(result.filterAttempts).toBeLessThanOrEqual(MAX_FILTER_ATTEMPTS);
    expect(result.numbers).toHaveLength(6);
  });

  it("falls back to an unconditioned sample if the filter cap is hit", () => {
    const result = generateTicketResult(GAMES.lotto, DEFAULT_FILTERS, {
      accept: () => false,
    });

    expect(result.filterAttempts).toBe(MAX_FILTER_ATTEMPTS);
    expect(result.filtered).toBe(false);
    expect(result.numbers).toHaveLength(6);
    expect(new Set(result.numbers).size).toBe(6);
  });
});

describe("smart filters", () => {
  it("rejects all-even and all-odd mains", () => {
    expect(
      passesFilters([2, 4, 6, 8, 10, 12], GAMES.lotto, { ...NO_FILTERS, balanceOddEven: true }),
    ).toBe(false);
    expect(
      passesFilters([1, 3, 5, 7, 9, 11], GAMES.lotto, { ...NO_FILTERS, balanceOddEven: true }),
    ).toBe(false);
    expect(
      passesFilters([1, 2, 3, 4, 5, 6], GAMES.lotto, { ...NO_FILTERS, balanceOddEven: true }),
    ).toBe(true);
  });

  it("keeps LOTTO sums inside 115–203", () => {
    const cfg = GAMES.lotto;
    const f = { ...NO_FILTERS, sumRange: true };
    expect(passesFilters([1, 2, 3, 4, 5, 6], cfg, f)).toBe(false);
    expect(combinationSum([10, 20, 30, 40, 45, 50])).toBe(195);
    expect(passesFilters([10, 20, 30, 40, 45, 50], cfg, f)).toBe(true);
  });

  it("requires a high/low split across the midpoint", () => {
    const cfg = GAMES.lotto;
    const f = { ...NO_FILTERS, highLowSplit: true };
    expect(passesFilters([1, 2, 3, 4, 5, 6], cfg, f)).toBe(false);
    expect(passesFilters([47, 48, 49, 50, 51, 52], cfg, f)).toBe(false);
    expect(passesFilters([1, 2, 27, 28, 40, 51], cfg, f)).toBe(true);
  });

  it("yields an abortable async batch without dropping ticket count", async () => {
    const tickets = await generateTicketsAsync(GAMES.daily, NO_FILTERS, 3);
    expect(tickets).toHaveLength(3);
    expect(tickets.every((t) => t.bonus === undefined)).toBe(true);
  });

  it("produces a conditioned LOTTO ticket inside the sum and band constraints", () => {
    const result = generateTicketResult(GAMES.lotto, {
      ...NO_FILTERS,
      sumRange: true,
      highLowSplit: true,
      balanceOddEven: true,
    });
    expect(result.filtered).toBe(true);
    const sum = combinationSum(result.numbers);
    expect(sum).toBeGreaterThanOrEqual(GAMES.lotto.sumMin);
    expect(sum).toBeLessThanOrEqual(GAMES.lotto.sumMax);
    const low = result.numbers.filter((n) => n <= GAMES.lotto.lowMax).length;
    expect(low).toBeGreaterThanOrEqual(GAMES.lotto.minBandCount);
    expect(result.numbers.length - low).toBeGreaterThanOrEqual(GAMES.lotto.minBandCount);
  });
});

describe("Smart Pick Engine", () => {
  it("detects arithmetic progressions and playslip grid alignments", () => {
    expect(longestArithmeticProgression([5, 10, 15, 20, 25, 30])).toEqual({ length: 6, step: 5 });
    expect(longestArithmeticProgression([4, 17, 23, 34, 41, 49]).length).toBeLessThan(3);

    // 1, 11, 21, 31, 41 is a full column on a 10-column playslip
    expect(maxPlayslipAlignment([1, 11, 21, 31, 41, 48])).toBeGreaterThanOrEqual(5);
  });

  it("scores split-resistant balanced tickets far higher than birthday/pattern tickets", () => {
    const birthdayPattern = scoreTicket([3, 7, 11, 15, 19, 23], GAMES.lotto, 7);
    const strongPick = scoreTicket([8, 19, 26, 34, 43, 51], GAMES.lotto, 44);

    expect(strongPick.overall).toBeGreaterThan(85);
    expect(birthdayPattern.overall).toBeLessThan(55);
    expect(strongPick.antiSplit).toBeGreaterThan(birthdayPattern.antiSplit);
    expect(strongPick.patternFree).toBeGreaterThan(birthdayPattern.patternFree);
  });

  it("penalizes echoing recently recorded past draws", () => {
    const ticket = [9, 18, 29, 34, 41, 48];
    const withoutHistory = scoreTicket(ticket, GAMES.lotto, 50, []);
    const withExactHistory = scoreTicket(ticket, GAMES.lotto, 50, [[9, 18, 29, 34, 41, 48]]);

    expect(withExactHistory.patternFree).toBeLessThan(withoutHistory.patternFree - 40);
  });

  it("generates high-strength, high-coverage multi-line batches across all SA games", () => {
    const lottoBatch = generateSmartBatch(GAMES.lotto, 5);
    expect(lottoBatch.tickets).toHaveLength(5);
    expect(lottoBatch.summary.avgStrength).toBeGreaterThanOrEqual(80);
    // 5 lines x 6 numbers = 30 slots; covering optimizer should cover well above 22 unique balls
    expect(lottoBatch.summary.uniqueNumbersCovered).toBeGreaterThanOrEqual(22);
    expect(lottoBatch.summary.estimatedCostZar).toBe(25);
    for (const t of lottoBatch.tickets) {
      expect(t.main).toHaveLength(6);
      expect(t.bonus).toBeDefined();
      expect(t.main).not.toContain(t.bonus);
    }

    const pbBatch = generateSmartBatch(GAMES.powerball, 5);
    expect(pbBatch.tickets).toHaveLength(5);
    expect(pbBatch.summary.estimatedCostZar).toBe(50);
    const uniquePowerBalls = new Set(pbBatch.tickets.map((t) => t.bonus));
    expect(uniquePowerBalls.size).toBeGreaterThanOrEqual(4);

    const dailyBatch = generateSmartBatch(GAMES.daily, 5);
    expect(dailyBatch.tickets).toHaveLength(5);
    expect(dailyBatch.tickets.every((t) => t.bonus === undefined)).toBe(true);
    expect(dailyBatch.summary.uniqueNumbersCovered).toBeGreaterThanOrEqual(20);
  });
});
