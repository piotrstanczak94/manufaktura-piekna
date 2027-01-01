import { useState } from "react";
import { ArrowUpRight, ChevronsLeftRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  beforeAfter,
  gallery,
  portfolio,
  type PortfolioItem,
} from "@/content/siteContent";
import { Photo } from "./primitives";

function BeforeAfter({
  before,
  after,
  caption,
  ratio = "2 / 1",
}: {
  before?: string | undefined;
  after?: string | undefined;
  caption: string;
  ratio?: string | undefined;
}) {
  const [pos, setPos] = useState(50);
  return (
    <figure>
      <div
        style={{ aspectRatio: ratio }}
        className="relative focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-foreground overflow-hidden rounded-2xl border border-border"
      >
        <Photo src={after} alt={`${caption} – po`} label="Zdjęcie PO" />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <Photo
            src={before}
            alt={`${caption} – przed`}
            label="Zdjęcie PRZED"
            className="bg-muted"
          />
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-gold"
          style={{ left: `${pos}%` }}
          aria-hidden
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border bg-card text-foreground shadow"
          style={{ left: `clamp(1.125rem, ${pos}%, calc(100% - 1.125rem))` }}
        >
          <ChevronsLeftRight size={20} />
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label={`Porównanie przed i po: ${caption}`}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <figcaption className="mt-3 text-center text-sm text-muted-foreground">
        {caption}
      </figcaption>
    </figure>
  );
}

type Filter = keyof typeof gallery.filters;
const filters = Object.keys(gallery.filters) as Filter[];

export function Portfolio() {
  const [active, setActive] = useState<Filter>("all");
  const [open, setOpen] = useState<PortfolioItem | null>(null);
  return (
    <section id="portfolio" className="wrap pad">
      <div className="heading">
        <div>
          <small>{gallery.eyebrow}</small>
          <h2>{gallery.title}</h2>
          <p>{gallery.intro}</p>
        </div>
        <div role="group" aria-label="Filtry portfolio" className="tabs">
          {filters.map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={active === key}
              onClick={() => setActive(key)}
            >
              {gallery.filters[key]}
            </button>
          ))}
        </div>
      </div>
      {active === "compare" ? (
        <div className="pairs">
          {beforeAfter.map((pair) => (
            <BeforeAfter key={pair.before} {...pair} />
          ))}
        </div>
      ) : (
        <div className={"photos " + active}>
          {portfolio
            .filter((item) => active === "all" || item.category === active)
            .map((item) => (
              <button
                type="button"
                className="item"
                data-layout={item.layout}
                key={item.src}
                onClick={() => setOpen(item)}
                aria-label={"Powiększ: " + item.caption}
              >
                <div className="frame">
                  <img
                    src={item.src}
                    loading="lazy"
                    decoding="async"
                    alt={item.alt}
                  />
                </div>
                <div className="caption">
                  <i style={{ background: item.color }} />
                  {item.caption}
                  <ArrowUpRight aria-hidden />
                </div>
              </button>
            ))}
        </div>
      )}
      <Dialog
        open={!!open}
        onOpenChange={(visible) => {
          if (!visible) setOpen(null);
        }}
      >
        <DialogContent
          aria-describedby={undefined}
          className="max-w-[min(94vw,64rem)] rounded-2xl"
        >
          <DialogTitle className="font-display text-2xl">
            {open?.caption}
          </DialogTitle>
          {open && (
            <img
              src={open.src}
              alt={open.alt}
              className="max-h-[75vh] w-full rounded-xl object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
