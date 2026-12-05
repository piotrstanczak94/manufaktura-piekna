// Przypięta nawigacja z płynnym przewijaniem; na mobile menu hamburger.
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { brand, nav } from "@/content/siteContent";

export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <a href="#top" className="flex min-w-0 items-center gap-3" aria-label={`${brand.name} – na górę strony`}>
          <img src={brand.logo} alt="" width={48} height={48} className="size-12 shrink-0 rounded-full object-contain" />
          <span className="truncate font-display text-lg">Manufaktura</span>
        </a>
        <nav aria-label="Główna" className="hidden lg:block">
          <ul className="flex items-center gap-6 text-sm">
            {nav.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} className="text-foreground/80 transition-colors hover:text-gold-deep">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <button
          type="button"
          className="grid min-h-11 min-w-11 place-items-center rounded-full lg:hidden"
          aria-label={open ? "Zamknij menu" : "Otwórz menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label="Menu mobilne" className="border-t border-border bg-background lg:hidden">
          <ul className="flex flex-col px-5 py-3">
            {nav.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} onClick={() => setOpen(false)} className="block py-3 font-display text-xl">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
