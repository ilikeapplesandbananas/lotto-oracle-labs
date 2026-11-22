import { Check, ChevronDown, Copy, RotateCcw, Sparkles } from "lucide-react";
import { useState } from "react";

import { TicketRow } from "@/components/TicketRow";
import { Button } from "@/components/ui/button";
import { useTicketBatch } from "@/hooks/use-ticket-batch";
import type { GameConfig } from "@/lib/lotto";
import { formatRand } from "@/lib/store";
import { cn } from "@/lib/utils";

const LINE_OPTIONS = [1, 2, 3, 5, 10] as const;

export function TicketGenerator({ game }: { game: GameConfig }) {
  const [lines, setLines] = useState<number>(3);
  const [copiedAll, setCopiedAll] = useState(false);
  const [showMethod, setShowMethod] = useState(false);
  const { tickets, summary, isGenerating, generate, clear } = useTicketBatch();

  const estimatedCost = lines * game.priceZar;

  const handleCopyAll = async () => {
    if (tickets.length === 0) return;
    const bonusLabel = game.bonus?.label ?? "Bonus";
    const text = tickets
      .map((t, i) => {
        const main = t.main.map((n) => String(n).padStart(2, "0")).join(" ");
        const bonus =
          t.bonus !== undefined ? ` + ${bonusLabel} ${String(t.bonus).padStart(2, "0")}` : "";
        return `Line ${String(i + 1).padStart(2, "0")}: ${main}${bonus}`;
      })
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="mt-6 space-y-5">
      <section className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/70 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{game.name}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{game.blurb}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>{game.drawDays}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-foreground">{game.odds}</span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-muted-foreground">Lines</span>
            <div
              role="group"
              aria-label="Number of lines"
              className="inline-flex rounded-xl bg-secondary p-1"
            >
              {LINE_OPTIONS.map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setLines(n)}
                  aria-pressed={lines === n}
                  className={cn(
                    "min-w-9 cursor-pointer rounded-lg px-2.5 py-1.5 font-mono text-xs font-semibold transition-all disabled:opacity-50",
                    lines === n
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
            <span className="font-mono text-xs text-muted-foreground">
              {formatRand(estimatedCost)}
            </span>
          </div>

          <Button
            size="lg"
            disabled={isGenerating}
            onClick={() => {
              void generate(game, lines);
            }}
            className="h-11 w-full cursor-pointer gap-2 rounded-xl px-5 font-semibold shadow-xs sm:w-auto"
          >
            <Sparkles className="h-4 w-4" />
            {isGenerating ? "Optimizing…" : "Generate smart picks"}
          </Button>
        </div>
      </section>

      <section aria-live="polite" aria-busy={isGenerating}>
        {tickets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">Ready to generate</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Select your lines and tap Generate to build a split-resistant, high-coverage set.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {summary && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    Avg strength{" "}
                    <strong className="font-mono font-semibold text-primary">
                      {summary.avgStrength}/100
                    </strong>
                  </span>
                  {tickets.length > 1 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        Pool covered{" "}
                        <strong className="font-mono font-semibold text-foreground">
                          {summary.uniqueNumbersCovered}/{summary.poolSize} (
                          {summary.coveragePercent}%)
                        </strong>
                      </span>
                    </>
                  )}
                  {summary.pastDrawsChecked > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Checked vs {summary.pastDrawsChecked} logged draws</span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void handleCopyAll()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    {copiedAll ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-primary" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy all
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={clear}
                    disabled={isGenerating}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Clear
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {tickets.map((t, i) => (
                <TicketRow key={t.id} ticket={t} line={i + 1} bonusLabel={game.bonus?.label} />
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border/70 bg-card/60">
        <button
          type="button"
          onClick={() => setShowMethod((v) => !v)}
          aria-expanded={showMethod}
          className="flex w-full cursor-pointer items-center justify-between px-5 py-3.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <span>How the Smart Engine optimizes your picks</span>
          <ChevronDown className={cn("h-4 w-4 transition-transform", showMethod && "rotate-180")} />
        </button>

        {showMethod && (
          <div className="space-y-3 border-t border-border/70 px-5 py-4 text-xs leading-relaxed text-muted-foreground">
            <p>
              Every draw is independent, so no algorithm can predict winning numbers or beat the
              base odds ({game.odds}). Instead, the Smart Engine evaluates dozens of
              cryptographically random candidates per line and optimizes what math can control:
            </p>
            <ul className="grid gap-2 sm:grid-cols-3">
              <li className="rounded-xl bg-secondary/60 p-3">
                <p className="font-semibold text-foreground">Split avoidance</p>
                <p className="mt-1">
                  Avoids crowded birthday numbers (1–31), lucky multiples, playslip lines, and
                  recently logged draws so a win is less likely to be shared.
                </p>
              </li>
              <li className="rounded-xl bg-secondary/60 p-3">
                <p className="font-semibold text-foreground">Multi-line coverage</p>
                <p className="mt-1">
                  Uses greedy covering-design selection across lines to maximize unique numbers and
                  minimize duplicate pairs.
                </p>
              </li>
              <li className="rounded-xl bg-secondary/60 p-3">
                <p className="font-semibold text-foreground">True CSPRNG randomness</p>
                <p className="mt-1">
                  Built on Web Crypto rejection sampling with randomized tie-breaking among top
                  candidates. 18+ only. Play responsibly.
                </p>
              </li>
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
