// Kontakt + krótki formularz wiadomości + stopka.
import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Loader2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { brand, contact } from "@/content/siteContent";
import { submitContact } from "@/lib/forms.functions";
import { Consent, Field } from "./Booking";
import { Reveal, Section, SectionHeading } from "./primitives";

export function Contact() {
  return (
    <Section id="kontakt">
      <SectionHeading eyebrow="Kontakt" title="Zapraszam do kontaktu" />
      <div className="grid gap-8 lg:grid-cols-2">
        <Reveal className="space-y-6">
          <p className="flex items-start gap-3 text-lg">
            <MapPin className="mt-1 size-5 shrink-0 text-gold-deep" aria-hidden />
            <span><strong className="font-medium">{brand.city}</strong><br /><span className="text-muted-foreground">{contact.areaText}</span></span>
          </p>
        </Reveal>
        <Reveal delay={120}><ContactForm /></Reveal>
      </div>
    </Section>
  );
}

function ContactForm() {
  const send = useServerFn(submitContact);
  const [state, setState] = useState<"idle" | "pending" | "done" | "error">("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setState("pending");
    try {
      await send({
        data: {
          name: String(f.get("name") ?? ""),
          email: String(f.get("email") ?? ""),
          message: String(f.get("message") ?? ""),
          consentRodo: f.get("rodo") === "on",
          website: String(f.get("website") ?? ""),
        },
      });
      form.reset();
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div id="formularz-kontaktowy" tabIndex={-1} className="rounded-2xl border border-border bg-card p-8 text-center" role="status">
        <h3 className="text-3xl">Dziękuję za wiadomość!</h3>
        <p className="mt-3 text-muted-foreground">Odpowiem najszybciej, jak to możliwe.</p>
      </div>
    );
  }

  return (
    <form id="formularz-kontaktowy" tabIndex={-1} onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-border bg-card p-6 sm:p-8">
      <h3 className="text-2xl">Krótka wiadomość</h3>
      <div className="hidden" aria-hidden><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <Field id="c-name" label="Imię *"><Input id="c-name" name="name" required minLength={2} autoComplete="given-name" /></Field>
      <Field id="c-email" label="E-mail *"><Input id="c-email" name="email" type="email" required autoComplete="email" /></Field>
      <Field id="c-msg" label="Treść *"><Textarea id="c-msg" name="message" required minLength={5} maxLength={2000} rows={4} /></Field>
      <Consent name="rodo">
        Wyrażam zgodę na przetwarzanie danych w celu odpowiedzi na wiadomość, zgodnie z{" "}
        <Link to="/polityka-prywatnosci" className="underline underline-offset-2">polityką prywatności</Link>. *
      </Consent>
      {state === "error" && <p className="text-sm text-destructive" role="alert">Nie udało się wysłać. Proszę sprawdzić pola i spróbować ponownie.</p>}
      <Button type="submit" className="w-full rounded-full" disabled={state === "pending"}>
        {state === "pending" && <Loader2 className="animate-spin" />} Wyślij wiadomość
      </Button>
    </form>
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
