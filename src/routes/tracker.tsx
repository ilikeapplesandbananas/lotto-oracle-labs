import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PiggyBank, Plus, Trash2, TrendingDown, TrendingUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GAMES, type GameId } from "@/lib/lotto";
import { formatRand, useLocalState } from "@/lib/store";
import { cn } from "@/lib/utils";

interface Entry {
  id: string;
  date: string;
  game: GameId;
  spent: number;
  won: number;
}

export const Route = createFileRoute("/tracker")({
  head: () => ({
    meta: [
      { title: "Spent vs Won Tracker — SA Lotto Number Generator" },
      {
        name: "description",
        content:
          "Track how much you spend on LOTTO, PowerBall and Daily LOTTO tickets versus what you win back over time.",
      },
      { property: "og:title", content: "Spent vs Won Tracker" },
      {
        property: "og:description",
        content: "See your real lottery return: money in versus money back, per game.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Tracker,
});

function Tracker() {
  const [entries, setEntries] = useLocalState<Entry[]>("sa-lotto-tracker", []);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [game, setGame] = useState<GameId>("lotto");
  const [spent, setSpent] = useState("");
  const [won, setWon] = useState("");

  const totalSpent = entries.reduce((s, e) => s + e.spent, 0);
  const totalWon = entries.reduce((s, e) => s + e.won, 0);
  const net = totalWon - totalSpent;
  const roi = totalSpent > 0 ? (totalWon / totalSpent) * 100 : 0;

  const add = () => {
    const s = Number(spent);
    const w = won === "" ? 0 : Number(won);
    if (!date || Number.isNaN(s) || s < 0 || Number.isNaN(w) || w < 0 || (s === 0 && w === 0)) return;
    setEntries((prev) =>
      [...prev, { id: crypto.randomUUID(), date, game, spent: s, won: w }].sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
    );
    setSpent("");
    setWon("");
  };

  const remove = (id: string) => setEntries((prev) => prev.filter((e) => e.id !== id));

  const perGame = (Object.keys(GAMES) as GameId[])
    .map((id) => {
      const rows = entries.filter((e) => e.game === id);
      const s = rows.reduce((a, e) => a + e.spent, 0);
      const w = rows.reduce((a, e) => a + e.won, 0);
      return { id, spent: s, won: w };
    })
    .filter((g) => g.spent > 0 || g.won > 0);

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs uppercase tracking-widest text-muted-foreground">
          <PiggyBank className="h-3.5 w-3.5 text-accent" />
          Saved on this device only
        </p>
        <h1 className="mt-5 text-5xl leading-none text-foreground sm:text-7xl">
          Spent <span className="text-primary">vs</span> Won
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground sm:text-base">
          Log each draw you play — what the tickets cost and what came back — and see your true
          return over time.
        </p>
      </header>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        <div className="panel p-6 text-center">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Total spent</p>
          <p className="mt-2 text-4xl text-foreground">{formatRand(totalSpent)}</p>
        </div>
        <div className="panel p-6 text-center">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Total won</p>
          <p className="mt-2 text-4xl text-foreground">{formatRand(totalWon)}</p>
        </div>
        <div className="panel p-6 text-center">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Net result</p>
          <p
            className={cn(
              "mt-2 flex items-center justify-center gap-2 text-4xl",
              net >= 0 ? "text-accent" : "text-destructive",
            )}
          >
            {net >= 0 ? <TrendingUp className="h-6 w-6" /> : <TrendingDown className="h-6 w-6" />}
            {formatRand(net)}
          </p>
          {totalSpent > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">{roi.toFixed(1)}% back of what you put in</p>
          )}
        </div>
      </section>

      <section className="panel mt-8 p-6 sm:p-8">
        <h2 className="text-2xl text-foreground">Add an entry</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-5">
          <div>
            <Label htmlFor="date" className="text-sm text-muted-foreground">Date</Label>
            <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="game" className="text-sm text-muted-foreground">Game</Label>
            <select
              id="game"
              value={game}
              onChange={(e) => setGame(e.target.value as GameId)}
              className="mt-1 h-10 w-full cursor-pointer rounded-md border border-input bg-secondary px-3 text-sm text-foreground"
            >
              <option value="lotto">LOTTO</option>
              <option value="powerball">PowerBall</option>
              <option value="daily">Daily LOTTO</option>
            </select>
          </div>
          <div>
            <Label htmlFor="spent" className="text-sm text-muted-foreground">Spent (R)</Label>
            <Input id="spent" type="number" min="0" step="0.01" placeholder="0.00" value={spent} onChange={(e) => setSpent(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="won" className="text-sm text-muted-foreground">Won (R)</Label>
            <Input id="won" type="number" min="0" step="0.01" placeholder="0.00" value={won} onChange={(e) => setWon(e.target.value)} className="mt-1" />
          </div>
          <div className="flex items-end">
            <Button onClick={add} className="w-full gap-2">
              <Plus /> Add
            </Button>
          </div>
        </div>
      </section>

      {perGame.length > 0 && (
        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {perGame.map((g) => (
            <div key={g.id} className="panel p-5">
              <h3 className="text-lg text-foreground">{GAMES[g.id].name.split(" /")[0]}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Spent {formatRand(g.spent)} · Won {formatRand(g.won)}
              </p>
              <p className={cn("mt-1 text-sm font-semibold", g.won - g.spent >= 0 ? "text-accent" : "text-destructive")}>
                {formatRand(g.won - g.spent)}
              </p>
            </div>
          ))}
        </section>
      )}

      <section className="mt-8 space-y-2" aria-live="polite">
        {entries.length === 0 ? (
          <p className="panel p-10 text-center text-sm text-muted-foreground">
            No entries yet — add your first ticket above.
          </p>
        ) : (
          entries.map((e) => (
            <article key={e.id} className="panel flex flex-wrap items-center gap-3 p-4 text-sm">
              <span className="w-28 shrink-0 text-muted-foreground">{e.date}</span>
              <span className="w-28 shrink-0 font-semibold text-foreground">
                {GAMES[e.game].name.split(" /")[0]}
              </span>
              <span className="text-muted-foreground">Spent {formatRand(e.spent)}</span>
              <span className={e.won > 0 ? "font-semibold text-accent" : "text-muted-foreground"}>
                Won {formatRand(e.won)}
              </span>
              <button
                onClick={() => remove(e.id)}
                aria-label="Delete entry"
                className="ml-auto cursor-pointer text-muted-foreground transition-colors hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
