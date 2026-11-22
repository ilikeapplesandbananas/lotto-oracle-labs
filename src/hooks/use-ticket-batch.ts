import { useCallback, useEffect, useRef, useState, useTransition } from "react";

import { generateSmartBatchOffThread } from "@/lib/generate-tickets-off-thread";
import type { BatchSummary, GameConfig, GameId, Ticket } from "@/lib/lotto";

interface StoredDraw {
  id: string;
  date: string;
  numbers: number[];
}

function readPastDrawsForGame(gameId: GameId): number[][] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem("sa-lotto-draws");
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<Record<GameId, StoredDraw[]>>;
    const draws = parsed[gameId];
    if (!Array.isArray(draws)) return [];
    return draws
      .map((d) => d.numbers)
      .filter((nums): nums is number[] => Array.isArray(nums) && nums.length > 0);
  } catch {
    return [];
  }
}

export function useTicketBatch() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [summary, setSummary] = useState<BatchSummary | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPending, startTransition] = useTransition();
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const clear = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setTickets([]);
    setSummary(null);
    setIsGenerating(false);
  }, []);

  const generate = useCallback(
    async (cfg: GameConfig, n: number) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsGenerating(true);
      try {
        const pastDraws = readPastDrawsForGame(cfg.id);
        const result = await generateSmartBatchOffThread(cfg, n, {
          pastDraws,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        startTransition(() => {
          setTickets(result.tickets);
          setSummary(result.summary);
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error(err);
      } finally {
        if (abortRef.current === controller) {
          setIsGenerating(false);
          abortRef.current = null;
        }
      }
    },
    [startTransition],
  );

  return { tickets, summary, isGenerating: isGenerating || isPending, generate, clear };
}
