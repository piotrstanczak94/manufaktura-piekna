// Proste sekcje treściowe: Hero, Jak to działa, Zasady, Usługi, Certyfikaty, O mnie, FAQ.
import { useState } from "react";
import { Check, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { about, brand, certificates, faq, hero, rules, services, steps } from "@/content/siteContent";
import { Photo, Reveal, Section, SectionHeading } from "./primitives";

export function Hero() {
  return (
    <section id="top" className="px-5 pb-20 pt-10 sm:pt-16">
      <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[1fr_1.1fr]">
        <Reveal className="text-center md:text-left">
          <p className="eyebrow">{brand.city} · {hero.fee}</p>
          <h1 className="mt-4 text-5xl sm:text-6xl lg:text-7xl">{hero.title}</h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground md:mx-0 mx-auto">{hero.subtitle}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
            <Button asChild size="lg" className="rounded-full px-8">
              <a href="#terminy">{hero.primaryCta}</a>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full border-gold px-8">
              <a href="#portfolio">{hero.secondaryCta}</a>
            </Button>
          </div>
        </Reveal>
        <Reveal className="hidden md:block" delay={150}>
          <img
            src={brand.logo}
            alt={`Logo ${brand.name} – stylizacja rzęs i paznokci`}
            width={896}
            height={896}
            fetchPriority="high"
            className="mx-auto w-full max-w-md rounded-[2rem] shadow-soft"
          />
        </Reveal>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <Section id="jak-to-dziala" className="bg-card">
      <SectionHeading eyebrow="Krok po kroku" title="Jak to działa" />
      <ol className="grid gap-6 md:grid-cols-3">
        {steps.map((s, i) => (
          <Reveal key={s.title} delay={i * 120}>
            <li className="h-full rounded-2xl border border-border bg-background p-8 text-center">
              <span className="font-display text-5xl text-gold-deep">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 text-2xl">{s.title}</h3>
              <p className="mt-3 text-muted-foreground">{s.text}</p>
            </li>
          </Reveal>
        ))}
      </ol>
    </Section>
  );
}

export function Rules() {
  return (
    <Section id="zasady">
      <SectionHeading eyebrow="Uczciwie i jasno" title="Zasady współpracy" />
      <div className="mx-auto max-w-3xl divide-y divide-border rounded-2xl border border-border bg-card">
        {rules.map((r) => (
          <Reveal key={r.title} className="flex gap-4 p-6 sm:p-8">
            <Heart className="mt-1 size-5 shrink-0 text-gold-deep" aria-hidden />
            <div>
              <h3 className="text-2xl">{r.title}</h3>
              <p className="mt-2 text-muted-foreground">{r.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export function Services() {
  return (
    <Section id="uslugi" className="bg-card">
      <SectionHeading eyebrow="Czym się zajmuję" title="Usługi" />
      <div className="grid gap-6 md:grid-cols-2">
        {services.map((s, i) => (
          <Reveal key={s.key} delay={i * 120}>
            <article className="h-full rounded-2xl border border-border bg-background p-8 sm:p-10">
              <h3 className="text-4xl">{s.title}</h3>
              <div className="gold-rule mt-4 w-12" aria-hidden />
              <p className="mt-5 text-muted-foreground">{s.text}</p>
              <ul className="mt-6 space-y-3">
                {s.items.map((it) => (
                  <li key={it} className="flex items-center gap-3">
                    <Check className="size-4 text-gold-deep" aria-hidden /> {it}
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export function Certificates() {
  const [active, setActive] = useState<number | null>(null);
  if (!certificates.length) return null;
  const cert = active !== null ? certificates[active] : null;
  return (
    <Section id="certyfikaty">
      <SectionHeading eyebrow="Kwalifikacje" title="Certyfikaty" />
      <ul className="grid gap-6 sm:grid-cols-3">
        {certificates.map((c, i) => (
          <li key={c.course}>
            <button
              type="button"
              onClick={() => setActive(i)}
              className="group block w-full text-left"
              aria-label={`Powiększ certyfikat: ${c.course}`}
            >
              <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-border transition-shadow group-hover:shadow-soft">
                <Photo src={c.src} alt={`Certyfikat: ${c.course}`} label="Skan certyfikatu" />
              </div>
              <p className="mt-3 font-display text-xl">{c.course}</p>
              <p className="text-sm text-muted-foreground">{c.organizer} · {c.year}</p>
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={active !== null} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-w-3xl">
          <DialogTitle className="font-display text-2xl">{cert?.course}</DialogTitle>
          <div className="aspect-[4/3] overflow-hidden rounded-xl">
            {cert && <Photo src={cert.src} alt={`Certyfikat: ${cert.course}`} label="Skan certyfikatu" />}
          </div>
          <p className="text-sm text-muted-foreground">{cert?.organizer} · {cert?.year}</p>
        </DialogContent>
      </Dialog>
    </Section>
  );
}

export function About() {
  return (
    <Section id="o-mnie" className="bg-card">
      <div className="mx-auto max-w-2xl">
        <Reveal>
          <p className="eyebrow">O mnie</p>
          <h2 className="mt-3 text-4xl sm:text-5xl">{about.title}</h2>
          <div className="gold-rule mt-5 w-16" aria-hidden />
          <div className="mt-6 space-y-4 text-muted-foreground">
            {about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </Reveal>
      </div>
    </Section>
  );
}

export function Faq() {
  return (
    <Section id="faq" className="bg-card">
      <SectionHeading eyebrow="Pytania" title="Najczęstsze pytania" />
      <Reveal className="mx-auto max-w-3xl">
        <Accordion type="single" collapsible className="rounded-2xl border border-border bg-background px-6">
          {faq.map((f, i) => (
            <AccordionItem key={f.q} value={`q${i}`}>
              <AccordionTrigger className="font-display text-xl hover:no-underline">{f.q}</AccordionTrigger>
              <AccordionContent className="text-base text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Reveal>
    </Section>
  );
}
