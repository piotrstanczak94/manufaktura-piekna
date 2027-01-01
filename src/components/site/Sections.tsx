import { useState } from "react";
import {
  CalendarDays,
  ArrowDown,
  ArrowUpRight,
  Flower2,
  Feather,
  MapPin,
  Heart,
  Mail,
  Camera,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  about,
  brand,
  certificates,
  hero,
  heroPhoto,
  highlights,
  sectionLabels,
  rules,
  services,
  steps,
} from "@/content/siteContent";
import { Photo, Reveal, Section, SectionHeading } from "./primitives";

const highlightIcons = [Flower2, Feather, MapPin, Heart];
const stepIcons = [CalendarDays, Mail, Camera];

export function Hero() {
  return (
    <>
      <div className="leaf-shadow" aria-hidden>
        {Array.from({ length: 11 }, (_, i) => (
          <i
            key={i}
            style={{
              top: i * 28,
              transform:
                "rotate(" + (i % 2 === 0 ? -49 + i * 6 : 12 + i * 4) + "deg)",
              width: 75 + 36 * Math.sin(i * 1.6),
            }}
          />
        ))}
      </div>
      <section className="wrap hero" id="powitanie">
        <div className="lead">
          <small>
            {brand.tagline} <b>·</b> {brand.city}
          </small>
          <h1>
            {hero.title[0]} <br />
            {hero.title[1]} <br />
            <em>{hero.title[2]}</em>
          </h1>
          <p>{hero.subtitle}</p>
          <div className="buttons">
            <a className="cta" href="#terminy">
              <CalendarDays aria-hidden />
              {hero.primaryCta}
            </a>
            <a href="#portfolio" className="cta line">
              {hero.secondaryCta}
              <ArrowDown aria-hidden />
            </a>
          </div>
        </div>
        <div className="arch">
          <img
            src={heroPhoto.src}
            srcSet={heroPhoto.srcSet}
            sizes={heroPhoto.sizes}
            alt={heroPhoto.alt}
            width={heroPhoto.width}
            height={heroPhoto.height}
            fetchPriority="high"
          />
        </div>
      </section>
      <div className="stripe">
        <ul className="wrap" role="list">
          {highlights.map(({ title, detail }, i) => {
            const Icon = highlightIcons[i] ?? Heart;
            return (
              <li key={title}>
                <Icon aria-hidden />
                <div>
                  <strong>{title}</strong>
                  {detail}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

export function Studio() {
  return (
    <div className="studio">
      <div className="wrap split pad">
        <section id="o-mnie">
          <small>{sectionLabels.about}</small>
          <h2>
            {about.title} <em>{about.name}</em>
          </h2>
          {about.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <a className="link" href="#kontakt">
            {sectionLabels.hello} <ArrowUpRight aria-hidden />
          </a>
        </section>
        <section id="uslugi">
          <small>{sectionLabels.offer}</small>
          <h2>{sectionLabels.services}</h2>
          {services.map(({ key, text, title, items }) => (
            <article key={key} id={"uslugi-" + key}>
              <h3>
                {key === "paznokcie" ? (
                  <Flower2 aria-hidden />
                ) : (
                  <Feather aria-hidden />
                )}
                {title}
              </h3>
              <p>{text}</p>
              <ul className="list">
                {items.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
export function HowItWorks() {
  return (
    <section id="jak-to-dziala" className="wrap pad">
      <div className="intro">
        <small>{sectionLabels.process}</small>
        <h2>
          {sectionLabels.how} <em>{sectionLabels.works}</em>
        </h2>
      </div>
      <ol className="steps">
        {steps.map((s, i) => {
          const Icon = stepIcons[i] ?? Heart;
          return (
            <li key={s.title}>
              <Icon aria-hidden />
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
export function Rules() {
  return (
    <section id="zasady">
      <small>{sectionLabels.terms}</small>
      <h3>{sectionLabels.rules}</h3>
      {rules.map((r) => (
        <article key={r.title}>
          <strong>{r.title}</strong>
          <p>{r.text}</p>
        </article>
      ))}
    </section>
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
                <Photo
                  src={c.src}
                  alt={`Certyfikat: ${c.course}`}
                  label="Skan certyfikatu"
                />
              </div>
              <p className="mt-3 font-display text-xl">{c.course}</p>
              <p className="text-sm text-muted-foreground">
                {c.organizer} · {c.year}
              </p>
            </button>
          </li>
        ))}
      </ul>
      <Dialog
        open={active !== null}
        onOpenChange={(o) => !o && setActive(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogTitle className="font-display text-2xl">
            {cert?.course}
          </DialogTitle>
          <div className="aspect-[4/3] overflow-hidden rounded-xl">
            {cert && (
              <Photo
                src={cert.src}
                alt={`Certyfikat: ${cert.course}`}
                label="Skan certyfikatu"
              />
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {cert?.organizer} · {cert?.year}
          </p>
        </DialogContent>
      </Dialog>
    </Section>
  );
}
