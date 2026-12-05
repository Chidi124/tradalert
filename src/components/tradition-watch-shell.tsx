import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, Scale, X } from "lucide-react";

import { Button } from "@/components/ui/button";

const navigation = [
  { to: "/", label: "Home" },
  { to: "/report", label: "Report a practice" },
  { to: "/explore", label: "Explore cases" },
  { to: "/report-status", label: "Check a report" },
  { to: "/admin", label: "Admin" },
] as const;

export function TraditionWatchShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex min-h-18 w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Tradition Watch home">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-brand-foreground">
              <Scale aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg font-semibold leading-tight text-foreground">
                Tradition Watch
              </span>
              <span className="hidden text-xs text-muted-foreground sm:block">
                Community voices. Dignity and justice.
              </span>
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-sm px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="md:hidden"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>

        {menuOpen ? (
          <nav
            id="mobile-navigation"
            aria-label="Main navigation"
            className="grid gap-1 border-t border-border px-4 py-3 md:hidden"
          >
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className="rounded-sm px-3 py-3 text-sm font-medium text-foreground hover:bg-secondary"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-secondary/60">
        <div className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-6 sm:px-6 md:grid-cols-[1fr_auto] md:items-center lg:px-8">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-gold text-gold-foreground">
              <span aria-hidden="true" className="text-base font-bold">!</span>
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">Need help now?</p>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">
                Tradition Watch is not an emergency service. If someone is in immediate danger, contact local emergency services or a trusted protection organisation.
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground md:text-right">
            Reports are reviewed before any details are shared publicly.
          </p>
        </div>
      </footer>
    </div>
  );
}