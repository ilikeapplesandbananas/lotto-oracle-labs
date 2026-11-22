import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { TicketGenerator } from "@/components/TicketGenerator";
import { GAMES, type GameId } from "@/lib/lotto";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SA Lotto Picks — Smart Number Generator" },
      {
        name: "description",
        content:
          "Generate smart, split-resistant South African LOTTO, PowerBall and Daily LOTTO picks with cryptographic randomness and multi-line coverage.",
      },
      { property: "og:title", content: "SA Lotto Picks — Smart Number Generator" },
      {
        property: "og:description",
        content:
          "Cryptographically secure smart picks for LOTTO, PowerBall and Daily LOTTO with anti-split scoring and multi-line coverage.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const GAME_IDS: GameId[] = ["lotto", "powerball", "daily"];

function Index() {
  const [gameId, setGameId] = useState<GameId>("lotto");
  const game = GAMES[gameId];

  return (
    <main className="mx-auto min-h-[calc(100vh-3.5rem)] w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Smart Lotto Picks
        </h1>
        <p className="text-sm text-muted-foreground">
          Cryptographically random South African lottery picks optimized for low jackpot-split risk
          and maximum multi-line coverage.
        </p>
      </header>

      <nav
        className="mt-6 grid grid-cols-3 gap-1 rounded-2xl bg-secondary p-1"
        aria-label="Game selection"
      >
        {GAME_IDS.map((id) => {
          const item = GAMES[id];
          const active = gameId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setGameId(id)}
              aria-pressed={active}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center rounded-xl px-3 py-2.5 text-center transition-all sm:flex-row sm:gap-2",
                active
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="text-sm font-semibold">{item.name}</span>
              <span className="font-mono text-[11px] text-muted-foreground">R{item.priceZar}</span>
            </button>
          );
        })}
      </nav>

      <TicketGenerator key={game.id} game={game} />
    </main>
  );
}
