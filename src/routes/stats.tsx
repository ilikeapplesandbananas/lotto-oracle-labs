import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BarChart3, Plus, Trash2 } from "lucide-react";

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

export const Route = createFileRoute("/stats")({
  head: () => ({
    meta: [
      { title: "Past-Draws Frequency — SA Lotto Number Generator" },
      {
        name: "description",
        content:
          "Enter past LOTTO, PowerBall or Daily LOTTO results and see how often each number has been drawn, as a colour heatmap.",
      },
      { property: "og:title", content: "Past-Draws Frequency Heatmap" },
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
  const gameDraws = draws[gameId] ?? [];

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
      setError(`Enter ${game.mainCount} different numbers between 1 and ${game.mainMax}.`);
      return;
    }
    setError("");
    setDraws((prev) => ({
      ...EMPTY,
      ...prev,
      [gameId]: [...(prev[gameId] ?? []), { id: crypto.randomUUID(), date, numbers: nums.sort((a, b) => a - b) }].sort(
        (a, b) => b.date.localeCompare(a.date),
      ),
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
    for (const d of gameDraws) for (const n of d.numbers) counts[n - 1] = (counts[n - 1] as number) + 1;
    return counts;
  }, [gameDraws, game.mainMax]);

  const maxFreq = Math.max(1, ...freq);

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs uppercase tracking-widest text-muted-foreground">
          <BarChart3 className="h-3.5 w-3.5 text-accent" />
          Your own results log · saved on this device
        </p>
        <h1 className="mt-5 text-5xl leading-none text-foreground sm:text-7xl">
          Past-Draws <span className="text-primary">Frequency</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground sm:text-base">
          Type in results from draws you followed and the heatmap shows how often each number came
          up. Remember: past frequency has no effect on future draws — every number keeps the same
          chance each time.
        </p>
      </header>

      <nav className="mt-10 flex flex-wrap justify-center gap-2" aria-label="Game selection">
        {(Object.keys(GAMES) as GameId[]).map((id) => (
          <button
            key={id}
            onClick={() => setGameId(id)}
            aria-pressed={gameId === id}
            className={cn(
              "cursor-pointer rounded-full border px-5 py-2 text-sm font-semibold transition-colors",
              gameId === id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {GAMES[id].name.split(" /")[0]}
          </button>
        ))}
      </nav>

      <section className="panel mt-8 p-6 sm:p-8">
        <h2 className="text-2xl text-foreground">Record a {game.name.split(" /")[0]} result</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_2fr_auto]">
          <div>
            <Label htmlFor="draw-date" className="text-sm text-muted-foreground">Draw date</Label>
            <Input id="draw-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="draw-numbers" className="text-sm text-muted-foreground">
              Main numbers ({game.mainCount} numbers, 1–{game.mainMax})
            </Label>
            <Input
              id="draw-numbers"
              placeholder={`e.g. 3 11 19 27 34${game.mainMax > 36 ? " 48" : ""}`}
              value={numbersText}
              onChange={(e) => setNumbersText(e.target.value)}
              className="mt-1"
            />
          </div>
          <div className="flex items-end">
            <Button onClick={add} className="w-full gap-2 sm:w-auto">
              <Plus /> Add draw
            </Button>
          </div>
        </div>
        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
      </section>

      <section className="panel mt-8 p-6 sm:p-8" aria-live="polite">
        <div className="flex items-baseline justify-between">
          <h2 className="text-2xl text-foreground">Heatmap</h2>
          <p className="text-sm text-muted-foreground">{gameDraws.length} draws recorded</p>
        </div>
        {gameDraws.length === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">
            Add some past results above and each number's square will light up by how often it was
            drawn.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-6 gap-2 sm:grid-cols-10">
            {freq.map((count, i) => (
              <div
                key={i}
                title={`${i + 1}: drawn ${count}×`}
                className="flex aspect-square items-center justify-center rounded-md border border-border text-sm font-semibold"
                style={{
                  backgroundColor:
                    count === 0 ? "transparent" : `hsl(var(--primary) / ${0.15 + (0.85 * count) / maxFreq})`,
                  color: count === 0 ? "hsl(var(--muted-foreground))" : "hsl(var(--primary-foreground))",
                }}
              >
                {i + 1}
              </div>
            ))}
          </div>
        )}
      </section>

      {gameDraws.length > 0 && (
        <section className="mt-8 space-y-2">
          {gameDraws.map((d) => (
            <article key={d.id} className="panel flex flex-wrap items-center gap-3 p-4 text-sm">
              <span className="w-28 shrink-0 text-muted-foreground">{d.date}</span>
              <span className="font-semibold tracking-wide text-foreground">
                {d.numbers.join(" · ")}
              </span>
              <button
                onClick={() => remove(d.id)}
                aria-label="Delete draw"
                className="ml-auto cursor-pointer text-muted-foreground transition-colors hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
