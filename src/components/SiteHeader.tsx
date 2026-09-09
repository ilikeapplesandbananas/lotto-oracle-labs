import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

const LINKS = [
  { to: "/", label: "Quick pick" },
  { to: "/stats", label: "Frequency" },
  { to: "/tracker", label: "Spend tracker" },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="font-display text-xl tracking-wide text-primary transition-opacity hover:opacity-80">
          SA Lotto Picks
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-1" aria-label="Main navigation">
          {LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{
                className:
                  "rounded-full bg-primary/15 px-3 py-1.5 text-sm font-semibold text-primary",
              }}
              activeOptions={link.to === "/" ? { exact: true } : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
