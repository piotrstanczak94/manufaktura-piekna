import { useState } from "react";
import { CalendarDays, Menu, X } from "lucide-react";
import { brand, nav, hero } from "@/content/siteContent";

export function Wordmark() {
  return (
    <a className="brand" href="#top" aria-label={brand.name}>
      {brand.wordmark[0]}
      <span>{brand.wordmark[1]}</span>
    </a>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <div className="wrap">
        <Wordmark />
        <nav id="site-nav" className={open ? "open" : ""} aria-label="Główna">
          {nav.map(({ id, label }) => (
            <a key={id} href={"#" + id} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
        </nav>
        <a className="cta" href="#terminy" onClick={() => setOpen(false)}>
          <CalendarDays aria-hidden />
          {hero.book}
        </a>
        <button
          aria-expanded={open}
          aria-controls="site-nav"
          className="menu"
          aria-label={open ? "Zamknij menu" : "Otwórz menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
