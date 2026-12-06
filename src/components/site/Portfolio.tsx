// Portfolio: zakładki, siatka z lightboxem i suwak przed/po.
import { useState } from "react";
import { ChevronsLeftRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { beforeAfter, nailArtSamples, portfolio, type PortfolioItem } from "@/content/siteContent";
import { Photo, Reveal, Section, SectionHeading } from "./primitives";

function Grid({ items, onOpen }: { items: PortfolioItem[]; onOpen: (i: PortfolioItem) => void }) {
  return (
    <ul className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((it) => (
        <li key={it.caption}>
          <button
            type="button"
            onClick={() => onOpen(it)}
            className="block bg-card aspect-[2/1] w-full overflow-hidden rounded-2xl border border-border transition-transform hover:-translate-y-1"
            aria-label={`Powiększ: ${it.caption}`}
          >
            <Photo src={it.src} alt={it.alt} label={it.caption} className="object-contain" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Suwak przed/po – sterowany zwykłym polem range (obsługa klawiatury). */
function BeforeAfter({ before, after, caption, ratio = "2 / 1" }: { before?: string | undefined; after?: string | undefined; caption: string; ratio?: string | undefined }) {
  const [pos, setPos] = useState(50);
  return (
    <figure>
      <div style={{ aspectRatio: ratio }} className="relative focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-foreground overflow-hidden rounded-2xl border border-border">
        <Photo src={after} alt={`${caption} – po`} label="Zdjęcie PO" />
        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <Photo src={before} alt={`${caption} – przed`} label="Zdjęcie PRZED" className="bg-muted" />
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-gold" style={{ left: `${pos}%` }} aria-hidden />
        <span aria-hidden className="pointer-events-none absolute top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border bg-card text-foreground shadow" style={{ left: `clamp(1.125rem, ${pos}%, calc(100% - 1.125rem))` }}><ChevronsLeftRight size={20} /></span>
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
      <figcaption className="mt-3 text-center text-sm text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

export function Portfolio() {
  const [open, setOpen] = useState<PortfolioItem | null>(null);
  return (
    <Section id="portfolio">
      <SectionHeading eyebrow="Moje prace" title="Portfolio" intro="Zdjęcia z kolejnych wizyt – portfolio rośnie z każdą modelką." />
      <Reveal>
        <Grid items={portfolio} onOpen={setOpen} />
      </Reveal>
      <div className="mx-auto mt-16 max-w-2xl">
        <h3 className="mb-6 text-center text-3xl">{nailArtSamples.caption}</h3>
        <button type="button" className="block w-full overflow-hidden rounded-2xl border border-border" onClick={() => setOpen(nailArtSamples)} aria-label={`Powiększ: ${nailArtSamples.caption}`}>
          <img src={nailArtSamples.src} alt={nailArtSamples.alt} width={1238} height={916} loading="lazy" className="h-auto w-full" />
        </button>
      </div>
      <h3 className="mb-6 mt-16 text-center text-3xl">Przed i po</h3>
      <div className="mx-auto grid max-w-2xl gap-6">
        {beforeAfter.map((b) => <BeforeAfter key={b.caption} {...b} />)}
      </div>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-2xl">
          <DialogTitle className="font-display text-2xl">{open?.caption}</DialogTitle>
          <div className="overflow-hidden rounded-xl">
            {open && <img src={open.src} alt={open.alt} className="max-h-[75vh] w-full object-contain" />}
          </div>
        </DialogContent>
      </Dialog>
    </Section>
  );
}
