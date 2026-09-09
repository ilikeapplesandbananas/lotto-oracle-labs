import { useCallback, useEffect, useRef, useState, useTransition } from "react";

import { generateTicketsOffThread } from "@/lib/generate-tickets-off-thread";
import type { Filters, GameConfig, Ticket } from "@/lib/lotto";

export function useTicketBatch() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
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
    setIsGenerating(false);
  }, []);

  const generate = useCallback(async (cfg: GameConfig, filters: Filters, n: number) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);
    try {
      const next = await generateTicketsOffThread(cfg, filters, n, controller.signal);
      if (controller.signal.aborted) return;
      startTransition(() => {
        setTickets(next);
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
  }, [startTransition]);

  return { tickets, isGenerating: isGenerating || isPending, generate, clear };
}
