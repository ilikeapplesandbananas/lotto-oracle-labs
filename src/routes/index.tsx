import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";

import { TicketGenerator } from "@/components/TicketGenerator";
import { GAMES, type GameId } from "@/lib/lotto";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SA Lotto Quick Pick | Random Number Generator" },
      {
        name: "description",
        content:
          "Generate truly random South African LOTTO, PowerBall and Daily LOTTO numbers with a cryptographic RNG, split-risk filters and real odds.",
      },
      { property: "og:title", content: "SA Lotto Quick Pick | Random Number Generator" },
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
  const game = GAMES[gameId];

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs uppercase tracking-widest text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-accent" />
          Fair random picks for South African lottery games
        </p>
        <h1 className="mt-5 text-5xl leading-none text-foreground sm:text-7xl">
          South African Lotto <span className="text-primary">Number Generator</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground sm:text-base">
          Generate quick picks using a secure random number generator. Each number has an equal
          chance, just like a fair lottery draw.
        </p>
      </header>

      <nav className="mt-10 flex flex-wrap justify-center gap-2" aria-label="Game selection">
        {GAME_IDS.map((id) => (
          <button
            key={id}
            onClick={() => setGameId(id)}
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

      <TicketGenerator key={game.id} game={game} />

      <section className="panel mt-10 p-6 text-sm text-muted-foreground sm:p-8">
        <h2 className="text-2xl text-foreground">About accuracy</h2>
        <p className="mt-3">
          This tool reproduces each game&apos;s exact format and uses a provably unbiased random
          source, so its output is statistically indistinguishable from a real draw. It cannot
          predict a future draw: each draw is independent, and no pattern, history or algorithm can
          improve the odds above {game.odds}. The filters above only reshape which uniform sets you
          accept. They do not increase the chance of winning. Play responsibly. You must be 18 or older.
        </p>
      </section>
    </main>
  );
}
