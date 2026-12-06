import { Link } from "@tanstack/react-router";
import { brand, contact } from "@/content/siteContent";
import { Reveal, Section } from "./primitives";

export function Contact() {
  return (
    <Section id="kontakt">
      <Reveal className="mx-auto max-w-2xl text-center">
        <h2 className="text-4xl sm:text-5xl">{contact.title}</h2>
        <p className="mt-4 text-muted-foreground">{contact.intro}</p>
        <a href={`mailto:${contact.email}`} className="mt-4 inline-flex min-h-11 items-center font-medium underline underline-offset-4">
          {contact.email}
        </a>
        <ul className="mt-4 flex flex-wrap justify-center gap-3">
          {contact.socialLinks.map(({ label, url }) => (
            <li key={label}>
              <a href={url} className="inline-flex min-h-11 items-center rounded-full border border-gold px-5 font-medium hover:bg-accent">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </Reveal>
    </Section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-border bg-card px-5 py-12">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center">
        <img src={brand.logo} alt={`Logo ${brand.name}`} width={120} height={120} loading="lazy" className="size-28 rounded-full" />
        <p className="font-display text-2xl">{brand.name}</p>
        <Link to="/polityka-prywatnosci" className="text-sm underline underline-offset-4">Polityka prywatności</Link>
        <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} {brand.name}</p>
      </div>
    </footer>
  );
}
