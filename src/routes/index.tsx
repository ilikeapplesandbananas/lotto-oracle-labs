import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Dices, ShieldCheck, Sparkles, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { LottoBall } from "@/components/LottoBall";
import { GAMES, generateTickets, type Filters, type GameId, type Ticket } from "@/lib/lotto";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SA Lotto Quick Pick — Certified-Style Random Number Generator" },
      {
        name: "description",
        content:
          "Generate truly random South African LOTTO, PowerBall and Daily LOTTO numbers with a cryptographic RNG, split-risk filters and real odds.",
      },
      { property: "og:title", content: "SA Lotto Quick Pick — Random Number Generator" },
      {
        property: "og:description",
        content:
          "Cryptographically secure quick picks for LOTTO, PowerBall and Daily LOTTO, with split-risk filters and true odds.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const GAME_IDS: GameId[] = ["lotto", "powerball", "daily"];
const TABS: Record<GameId, string> = {
  lotto: "LOTTO",
  powerball: "PowerBall",
  daily: "Daily LOTTO",
};

function Index() {
  const [gameId, setGameId] = useState<GameId>("lotto");
  const [lines, setLines] = useState(1);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [filters, setFilters] = useState<Filters>({
    reduceSplitRisk: true,
    avoidConsecutive: true,
    balanceOddEven: true,
  });

  const game = GAMES[gameId];

  const draw = () => setTickets(generateTickets(game, filters, lines));

  const switchGame = (id: GameId) => {
    setGameId(id);
    setTickets([]);
  };

  const toggle = (key: keyof Filters) => (v: boolean) => setFilters((f) => ({ ...f, [key]: v }));

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs uppercase tracking-widest text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-accent" />
          Cryptographic RNG · unbiased draw simulation
        </p>
        <h1 className="mt-5 text-5xl leading-none text-foreground sm:text-7xl">
          South African Lotto <span className="text-primary">Number Generator</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground sm:text-base">
          Every set is drawn with a hardware-seeded cryptographic random generator using rejection
          sampling, so each number has exactly equal probability — the same fairness principle as a
          certified ball machine.
        </p>
      </header>

      <nav className="mt-10 flex flex-wrap justify-center gap-2" aria-label="Game selection">
        {GAME_IDS.map((id) => (
          <button
            key={id}
            onClick={() => switchGame(id)}
            aria-pressed={gameId === id}
            className={cn(
              "rounded-full border px-5 py-2 text-sm font-semibold transition-colors cursor-pointer",
              gameId === id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {TABS[id]}
          </button>
        ))}
      </nav>

      <section className="panel mt-8 p-6 sm:p-8">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl text-foreground">{game.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{game.blurb}</p>
          </div>
          <p className="text-sm text-muted-foreground">
            Jackpot odds <span className="font-semibold text-primary">{game.odds}</span>
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <FilterToggle
            id="split"
            label="Reduce split risk"
            hint="Force high numbers above 31 that birthday players skip."
            checked={filters.reduceSplitRisk}
            onChange={toggle("reduceSplitRisk")}
          />
          <FilterToggle
            id="runs"
            label="Avoid slip patterns"
            hint="Rejects runs of 3+ consecutive numbers."
            checked={filters.avoidConsecutive}
            onChange={toggle("avoidConsecutive")}
          />
          <FilterToggle
            id="parity"
            label="Balance odd / even"
            hint="Never all-odd or all-even sets."
            checked={filters.balanceOddEven}
            onChange={toggle("balanceOddEven")}
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Label htmlFor="lines" className="text-sm text-muted-foreground">
              Lines
            </Label>
            <select
              id="lines"
              value={lines}
              onChange={(e) => setLines(Number(e.target.value))}
              className="h-10 cursor-pointer rounded-md border border-input bg-secondary px-3 text-sm text-foreground"
            >
              {[1, 2, 3, 5, 10, 20].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <Button size="lg" onClick={draw} className="gap-2">
            <Dices /> Generate numbers
          </Button>
          {tickets.length > 0 && (
            <Button size="lg" variant="ghost" onClick={() => setTickets([])} className="gap-2">
              <Trash2 /> Clear
            </Button>
          )}
        </div>
      </section>

      <section className="mt-8 space-y-4" aria-live="polite">
        {tickets.length === 0 ? (
          <p className="panel flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" /> Your generated numbers will appear here.
          </p>
        ) : (
          tickets.map((t, i) => (
            <article key={t.id} className="panel flex flex-wrap items-center gap-3 p-5">
              <span className="w-14 shrink-0 text-xs uppercase tracking-widest text-muted-foreground">
                Line {i + 1}
              </span>
              {t.main.map((n, j) => (
                <LottoBall key={n} value={n} delay={j * 60} />
              ))}
              {t.bonus !== undefined && (
                <>
                  <span className="px-1 text-xs uppercase tracking-widest text-muted-foreground">
                    {game.bonus?.label}
                  </span>
                  <LottoBall value={t.bonus} bonus delay={t.main.length * 60} />
                </>
              )}
            </article>
          ))
        )}
      </section>

      <section className="panel mt-10 p-6 text-sm text-muted-foreground sm:p-8">
        <h2 className="text-2xl text-foreground">About accuracy</h2>
        <p className="mt-3">
          This tool reproduces each game's exact format and uses a provably unbiased random source,
          so its output is statistically indistinguishable from a real draw. It cannot predict a
          future draw: each draw is independent, and no pattern, history or algorithm can improve
          the odds above {game.odds}. The filters above only reduce how likely you are to
          <em> share </em> a jackpot, never how likely you are to win one. Play responsibly — 18+.
        </p>
      </section>
    </main>
  );
}

function FilterToggle({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border bg-secondary/40 p-4">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <div>
        <Label htmlFor={id} className="cursor-pointer text-sm font-semibold text-foreground">
          {label}
        </Label>
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}
