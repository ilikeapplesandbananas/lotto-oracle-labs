import { Link } from "@tanstack/react-router";

const LINKS = [
  { to: "/", label: "Generator" },
  { to: "/stats", label: "Draws" },
  { to: "/tracker", label: "Tracker" },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight text-foreground transition-opacity hover:opacity-80"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-primary font-mono text-xs font-semibold text-primary-foreground shadow-xs"
          >
            SA
          </span>
          <span>Lotto Picks</span>
        </Link>

        <nav className="flex items-center gap-1" aria-label="Main navigation">
          {LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeProps={{
                className:
                  "rounded-lg bg-secondary px-3 py-1.5 text-sm font-semibold text-foreground",
              }}
              {...(link.to === "/" ? { activeOptions: { exact: true } } : {})}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
