import { Check, ChevronDown, Copy } from "lucide-react";
import { useState } from "react";

import { LottoBall } from "@/components/LottoBall";
import { combinationSum, type Ticket } from "@/lib/lotto";
import { cn } from "@/lib/utils";

function formatTicketText(ticket: Ticket, bonusLabel?: string): string {
  const main = ticket.main.map((n) => String(n).padStart(2, "0")).join(" ");
  if (ticket.bonus === undefined) return main;
  const label = bonusLabel ?? "Bonus";
  return `${main} + ${label} ${String(ticket.bonus).padStart(2, "0")}`;
}

export function TicketRow({
  ticket,
  line,
  bonusLabel,
}: {
  ticket: Ticket;
  line: number;
  bonusLabel?: string | undefined;
}) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const score = ticket.score;
  const sum = score?.sum ?? combinationSum(ticket.main);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatTicketText(ticket, bonusLabel));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <article className="panel overflow-hidden transition-colors hover:border-border/80">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
        <span className="w-6 shrink-0 font-mono text-xs font-medium text-muted-foreground">
          {String(line).padStart(2, "0")}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {ticket.main.map((n, j) => (
            <LottoBall key={n} value={n} delay={j * 35} />
          ))}

          {ticket.bonus !== undefined && (
            <>
              <span
                aria-hidden="true"
                className="mx-0.5 text-xs font-medium text-muted-foreground/70"
              >
                +
              </span>
              <LottoBall value={ticket.bonus} bonus delay={ticket.main.length * 35} />
            </>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          {score && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              title="View pick strength breakdown"
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 font-mono text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
            >
              <span>{score.overall}</span>
              <span className="font-sans font-normal text-primary/70">/100</span>
              <ChevronDown
                className={cn("h-3 w-3 transition-transform", expanded && "rotate-180")}
              />
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label={`Copy line ${line}`}
            title="Copy numbers"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-primary" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {expanded && score && (
        <div className="border-t border-border/70 bg-secondary/40 px-4 py-3 text-xs text-muted-foreground sm:px-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Metric label="Split-safe" value={`${score.antiSplit}/100`} />
            <Metric label="Pattern-free" value={`${score.patternFree}/100`} />
            <Metric label="Balance" value={`${score.balance}/100`} />
            <Metric label="Sum / >31" value={`${sum} · ${score.aboveCalendar} high`} />
          </div>
        </div>
      )}
    </article>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-mono font-medium text-foreground">{value}</p>
    </div>
  );
}
