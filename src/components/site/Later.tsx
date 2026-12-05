// TODO: Funkcje "na później" – gotowe komponenty, renderowane tylko gdy
// SHOW_PRICING / SHOW_BOOKING w siteContent.ts zostaną ustawione na true.
import { pricing } from "@/content/siteContent";
import { Section, SectionHeading } from "./primitives";

export function PricingSection() {
  return (
    <Section id="cennik">
      <SectionHeading eyebrow="Ceny" title="Cennik" />
      <ul className="mx-auto max-w-xl divide-y divide-border rounded-2xl border border-border bg-card">
        {pricing.map((p) => (
          <li key={p.name} className="flex justify-between p-5"><span>{p.name}</span><span className="font-display text-xl">{p.price}</span></li>
        ))}
      </ul>
    </Section>
  );
}

export function OnlineBookingSection() {
  return (
    <Section id="rezerwacja">
      <SectionHeading eyebrow="Rezerwacja" title="Rezerwacja online" intro="Tu pojawi się pełna rezerwacja online z natychmiastowym potwierdzeniem." />
    </Section>
  );
}
