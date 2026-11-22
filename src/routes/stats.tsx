import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GAMES, type GameId } from "@/lib/lotto";
import { useLocalState } from "@/lib/store";
import { cn } from "@/lib/utils";

interface Draw {
  id: string;
  date: string;
  numbers: number[];
}

type DrawsByGame = Record<GameId, Draw[]>;

const EMPTY: DrawsByGame = { lotto: [], powerball: [], daily: [] };
const GAME_IDS: GameId[] = ["lotto", "powerball", "daily"];

export const Route = createFileRoute("/stats")({
  head: () => ({
    meta: [
      { title: "Draws & Frequency | SA Lotto Picks" },
      {
        name: "description",
        content:
          "Log past LOTTO, PowerBall, or Daily LOTTO draw results to view a frequency heatmap and help avoid repeating recent draws.",
      },
      { property: "og:title", content: "Draws & Frequency Heatmap" },
      {
        property: "og:description",
        content: "Record real draw results and visualise number frequency per game.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Stats,
});

function Stats() {
  const [draws, setDraws] = useLocalState<DrawsByGame>("sa-lotto-draws", EMPTY);
  const [gameId, setGameId] = useState<GameId>("lotto");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [numbersText, setNumbersText] = useState("");
  const [error, setError] = useState("");

  const game = GAMES[gameId];
  const gameDraws = useMemo(() => draws[gameId] ?? [], [draws, gameId]);

  const add = () => {
    const nums = numbersText
      .split(/[\s,;+]+/)
      .filter(Boolean)
      .map(Number)
      .slice(0, game.mainCount);
    const valid =
      nums.length === game.mainCount &&
      nums.every((n) => Number.isInteger(n) && n >= 1 && n <= game.mainMax) &&
      new Set(nums).size === nums.length;
    if (!date || !valid) {
      setError(`Enter ${game.mainCount} unique numbers between 1 and ${game.mainMax}.`);
      return;
    }
    setError("");
    setDraws((prev) => ({
      ...EMPTY,
      ...prev,
      [gameId]: [
        ...(prev[gameId] ?? []),
        { id: crypto.randomUUID(), date, numbers: nums.sort((a, b) => a - b) },
      ].sort((a, b) => b.date.localeCompare(a.date)),
    }));
    setNumbersText("");
  };

  const remove = (id: string) =>
    setDraws((prev) => ({
      ...EMPTY,
      ...prev,
      [gameId]: (prev[gameId] ?? []).filter((d) => d.id !== id),
    }));

  const freq = useMemo(() => {
    const counts = new Array<number>(game.mainMax).fill(0);
    for (const d of gameDraws) {
      for (const n of d.numbers) {
        if (n >= 1 && n <= game.mainMax) {
          counts[n - 1] = (counts[n - 1] ?? 0) + 1;
        }
      }
    }
    return counts;
  }, [gameDraws, game.mainMax]);

  const maxFreq = Math.max(1, ...freq);

  const hottest = useMemo(() => {
    if (gameDraws.length === 0) return [];
    return freq
      .map((count, idx) => ({ num: idx + 1, count }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count || a.num - b.num)
      .slice(0, 5);
  }, [freq, gameDraws.length]);

  return (
    <main className="mx-auto min-h-[calc(100vh-3.5rem)] w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Past Draws
        </h1>
        <p className="text-sm text-muted-foreground">
          Record draw results locally. Logged draws power the frequency heatmap and help the Smart
          Engine avoid repeating recent combinations.
        </p>
      </header>

      <nav
        className="mt-6 grid grid-cols-3 gap-1 rounded-2xl bg-secondary p-1"
        aria-label="Game selection"
      >
        {GAME_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setGameId(id);
              setError("");
            }}
            aria-pressed={gameId === id}
            className={cn(
              "cursor-pointer rounded-xl px-3 py-2 text-sm font-semibold transition-all",
              gameId === id
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {GAMES[id].name}
          </button>
        ))}
      </nav>

      <section className="panel mt-6 p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-foreground">Log a {game.name} draw</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-[150px_1fr_auto]">
          <div>
            <Label htmlFor="draw-date" className="text-xs text-muted-foreground">
              Date
            </Label>
            <Input
              id="draw-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 h-10 rounded-xl"
            />
          </div>
          <div>
            <Label htmlFor="draw-numbers" className="text-xs text-muted-foreground">
              {game.mainCount} numbers (1–{game.mainMax})
            </Label>
            <Input
              id="draw-numbers"
              placeholder={`e.g. 4 12 19 28 35${game.mainCount === 6 ? " 49" : ""}`}
              value={numbersText}
              onChange={(e) => setNumbersText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") add();
              }}
              className="mt-1.5 h-10 rounded-xl font-mono"
            />
          </div>
          <div className="flex items-end">
            <Button
              onClick={add}
              className="h-10 w-full cursor-pointer gap-1.5 rounded-xl sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
        </div>
        {error && <p className="mt-2.5 text-xs font-medium text-destructive">{error}</p>}
      </section>

      <section className="panel mt-5 p-5 sm:p-6" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Frequency heatmap</h2>
          <p className="font-mono text-xs text-muted-foreground">
            {gameDraws.length} {gameDraws.length === 1 ? "draw" : "draws"}
          </p>
        </div>

        {gameDraws.length === 0 ? (
          <p className="mt-4 text-xs text-muted-foreground">
            Add past results above to visualize frequency. Every number retains equal odds in future
            draws.
          </p>
        ) : (
          <>
            {hottest.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>Most drawn:</span>
                {hottest.map((h) => (
                  <span
                    key={h.num}
                    className="rounded-md bg-primary/10 px-2 py-0.5 font-mono font-medium text-primary"
                  >
                    {String(h.num).padStart(2, "0")} ({h.count}×)
                  </span>
                ))}
              </div>
            )}

            <div className="mt-5 grid grid-cols-6 gap-1.5 sm:grid-cols-10">
              {freq.map((count, i) => {
                const intensity = count === 0 ? 0 : Math.round(18 + (82 * count) / maxFreq);
                const strong = count > 0 && count / maxFreq >= 0.55;
                return (
                  <div
                    key={i}
                    title={`Number ${i + 1}: drawn ${count}×`}
                    className="flex aspect-square flex-col items-center justify-center rounded-lg border border-border/60 font-mono text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor:
                        count === 0
                          ? "var(--color-secondary)"
                          : `color-mix(in oklch, var(--color-primary) ${intensity}%, var(--color-card))`,
                      color: strong ? "var(--color-primary-foreground)" : "var(--color-foreground)",
                    }}
                  >
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    {count > 0 && (
                      <span className="text-[10px] font-normal opacity-80">{count}×</span>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {gameDraws.length > 0 && (
        <section className="mt-5 space-y-2">
          {gameDraws.map((d) => (
            <article
              key={d.id}
              className="panel flex flex-wrap items-center gap-3 px-4 py-3 text-sm"
            >
              <span className="w-24 shrink-0 font-mono text-xs text-muted-foreground">
                {d.date}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {d.numbers.map((n) => (
                  <span
                    key={n}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-secondary font-mono text-xs font-semibold text-foreground"
                  >
                    {String(n).padStart(2, "0")}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => remove(d.id)}
                aria-label="Delete draw"
                className="ml-auto inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
