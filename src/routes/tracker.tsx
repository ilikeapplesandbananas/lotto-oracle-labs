import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";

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
      { title: "Spend Tracker | SA Lotto Picks" },
      {
        name: "description",
        content:
          "Track what you spend on LOTTO, PowerBall and Daily LOTTO tickets versus what you win back over time.",
      },
      { property: "og:title", content: "Spend & Win Tracker" },
      {
        property: "og:description",
        content: "Track your real lottery spend versus winnings, saved locally on your device.",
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
    if (!date || Number.isNaN(s) || s < 0 || Number.isNaN(w) || w < 0 || (s === 0 && w === 0)) {
      return;
    }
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
    <main className="mx-auto min-h-[calc(100vh-3.5rem)] w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Spend Tracker
        </h1>
        <p className="text-sm text-muted-foreground">
          Keep a private, on-device ledger of ticket spend versus winnings.
        </p>
      </header>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="panel p-5">
          <p className="text-xs font-medium text-muted-foreground">Total spent</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-foreground">
            {formatRand(totalSpent)}
          </p>
        </div>
        <div className="panel p-5">
          <p className="text-xs font-medium text-muted-foreground">Total won</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-foreground">
            {formatRand(totalWon)}
          </p>
        </div>
        <div className="panel p-5">
          <p className="text-xs font-medium text-muted-foreground">Net result</p>
          <p
            className={cn(
              "mt-1.5 font-mono text-2xl font-semibold",
              net >= 0 ? "text-primary" : "text-destructive",
            )}
          >
            {net > 0 ? "+" : ""}
            {formatRand(net)}
          </p>
          {totalSpent > 0 && (
            <p className="mt-0.5 text-xs text-muted-foreground">{roi.toFixed(1)}% return</p>
          )}
        </div>
      </section>

      <section className="panel mt-5 p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-foreground">Add entry</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-5">
          <div>
            <Label htmlFor="date" className="text-xs text-muted-foreground">
              Date
            </Label>
            <Input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 h-10 rounded-xl"
            />
          </div>
          <div>
            <Label htmlFor="game" className="text-xs text-muted-foreground">
              Game
            </Label>
            <div className="relative mt-1.5">
              <select
                id="game"
                value={game}
                onChange={(e) => setGame(e.target.value as GameId)}
                className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-input bg-card py-2 pr-8 pl-3 text-sm leading-tight text-foreground shadow-2xs"
              >
                <option value="lotto">LOTTO</option>
                <option value="powerball">PowerBall</option>
                <option value="daily">Daily LOTTO</option>
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="spent" className="text-xs text-muted-foreground">
              Spent (R)
            </Label>
            <Input
              id="spent"
              type="number"
              min="0"
              step="0.01"
              placeholder={`${GAMES[game].priceZar}.00`}
              value={spent}
              onChange={(e) => setSpent(e.target.value)}
              className="mt-1.5 h-10 rounded-xl font-mono"
            />
          </div>
          <div>
            <Label htmlFor="won" className="text-xs text-muted-foreground">
              Won (R)
            </Label>
            <Input
              id="won"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={won}
              onChange={(e) => setWon(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") add();
              }}
              className="mt-1.5 h-10 rounded-xl font-mono"
            />
          </div>
          <div className="flex items-end">
            <Button onClick={add} className="h-10 w-full cursor-pointer gap-1.5 rounded-xl">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
        </div>
      </section>

      {perGame.length > 0 && (
        <section className="mt-5 grid gap-3 sm:grid-cols-3">
          {perGame.map((g) => (
            <div key={g.id} className="panel p-4">
              <h3 className="text-sm font-semibold text-foreground">{GAMES[g.id].name}</h3>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                {formatRand(g.spent)} in · {formatRand(g.won)} back
              </p>
              <p
                className={cn(
                  "mt-1 font-mono text-sm font-semibold",
                  g.won - g.spent >= 0 ? "text-primary" : "text-destructive",
                )}
              >
                {g.won - g.spent > 0 ? "+" : ""}
                {formatRand(g.won - g.spent)}
              </p>
            </div>
          ))}
        </section>
      )}

      <section className="mt-5 space-y-2" aria-live="polite">
        {entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-10 text-center">
            <p className="text-sm font-medium text-foreground">No entries yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Log your first ticket above to track your net return.
            </p>
          </div>
        ) : (
          entries.map((e) => (
            <article
              key={e.id}
              className="panel flex flex-wrap items-center gap-3 px-4 py-3 text-sm"
            >
              <span className="w-24 shrink-0 font-mono text-xs text-muted-foreground">
                {e.date}
              </span>
              <span className="w-24 shrink-0 font-semibold text-foreground">
                {GAMES[e.game].name}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                Spent {formatRand(e.spent)}
              </span>
              <span
                className={cn(
                  "font-mono text-xs",
                  e.won > 0 ? "font-semibold text-primary" : "text-muted-foreground",
                )}
              >
                Won {formatRand(e.won)}
              </span>
              <button
                type="button"
                onClick={() => remove(e.id)}
                aria-label="Delete entry"
                className="ml-auto inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
