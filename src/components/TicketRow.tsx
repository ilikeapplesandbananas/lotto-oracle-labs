import { LottoBall } from "@/components/LottoBall";
import { combinationSum, type Ticket } from "@/lib/lotto";

export function TicketRow({
  ticket,
  line,
  bonusLabel,
}: {
  ticket: Ticket;
  line: number;
  bonusLabel?: string | undefined;
}) {
  return (
    <article className="panel flex flex-wrap items-center gap-3 p-5">
      <span className="w-14 shrink-0 text-xs uppercase tracking-widest text-muted-foreground">
        Line {line}
      </span>
      {ticket.main.map((n, j) => (
        <LottoBall key={n} value={n} delay={j * 60} />
      ))}
      {ticket.bonus !== undefined && (
        <>
          <span className="px-1 text-xs uppercase tracking-widest text-muted-foreground">
            {bonusLabel}
          </span>
          <LottoBall value={ticket.bonus} bonus delay={ticket.main.length * 60} />
        </>
      )}
      <span className="ml-auto flex flex-col items-end text-xs text-muted-foreground">
        <span>Total {combinationSum(ticket.main)}</span>
        <span>
          {ticket.filtered ? (
            <>
              Filtered pick, {ticket.filterAttempts} attempt
              {ticket.filterAttempts === 1 ? "" : "s"}
            </>
          ) : (
            "Random pick"
          )}
        </span>
      </span>
    </article>
  );
}
