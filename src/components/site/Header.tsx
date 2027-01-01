import { useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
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
  const menuButton = useRef<HTMLButtonElement>(null);
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          menuButton.current?.focus();
        }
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
          ref={menuButton}
          type="button"
          aria-expanded={open}
          aria-controls="site-nav"
          className="menu"
          aria-label={open ? "Zamknij menu" : "Otwórz menu"}
          onClick={() => setOpen((previous) => !previous)}
        >
          <span className="menu-icon" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>
      </div>
    </header>
  );
}
