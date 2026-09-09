import { Dices, Sparkles, Trash2 } from "lucide-react";

import { TicketRow } from "@/components/TicketRow";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useTicketBatch } from "@/hooks/use-ticket-batch";
import { DEFAULT_FILTERS, type Filters, type GameConfig } from "@/lib/lotto";
import { useState } from "react";

export function TicketGenerator({ game }: { game: GameConfig }) {
  const [lines, setLines] = useState(1);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const { tickets, isGenerating, generate, clear } = useTicketBatch();

  const toggle = (key: keyof Filters) => (v: boolean) => setFilters((f) => ({ ...f, [key]: v }));

  return (
    <>
      <section className="panel mt-8 p-6 sm:p-8">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl text-foreground">{game.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{game.blurb}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Pick {game.drawCount} numbers from 1 to {game.poolSize}. {game.hasBonus ? `Bonus number range: 1 to ${game.bonusPoolSize}.` : ""}
            </p>
          </div>
          <p className="text-sm text-muted-foreground">
            Jackpot odds <span className="font-semibold text-primary">{game.odds}</span>
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
            label="Odd / even balance"
            hint="Avoids tickets where every main number is odd or every number is even."
            checked={filters.balanceOddEven}
            onChange={toggle("balanceOddEven")}
          />
          <FilterToggle
            id="sum"
            label="Sum range"
            hint={`Keeps the main number total between ${game.sumMin} and ${game.sumMax}.`}
            checked={filters.sumRange}
            onChange={toggle("sumRange")}
          />
          <FilterToggle
            id="bands"
            label="High / low split"
            hint={`Uses at least ${game.minBandCount} numbers from 1 to ${game.lowMax} and ${game.minBandCount} from ${game.lowMax + 1} to ${game.poolSize}.`}
            checked={filters.highLowSplit}
            onChange={toggle("highLowSplit")}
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
              disabled={isGenerating}
              onChange={(e) => setLines(Number(e.target.value))}
              className="h-10 cursor-pointer rounded-md border border-input bg-secondary px-3 text-sm text-foreground disabled:opacity-50"
            >
              {[1, 2, 3, 5, 10, 20].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <Button
            size="lg"
            className="gap-2"
            disabled={isGenerating}
            onClick={() => {
              void generate(game, filters, lines);
            }}
          >
            <Dices />
            {isGenerating ? "Generating picks" : "Generate picks"}
          </Button>
          {tickets.length > 0 && (
            <Button size="lg" variant="ghost" onClick={clear} className="gap-2" disabled={isGenerating}>
              <Trash2 /> Clear
            </Button>
          )}
        </div>
      </section>

      <section className="mt-8 space-y-4" aria-live="polite" aria-busy={isGenerating}>
        {tickets.length === 0 ? (
          <p className="panel flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" /> Your generated numbers will appear here.
          </p>
        ) : (
          tickets.map((t, i) => (
            <TicketRow key={t.id} ticket={t} line={i + 1} bonusLabel={game.bonus?.label} />
          ))
        )}
      </section>
    </>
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
