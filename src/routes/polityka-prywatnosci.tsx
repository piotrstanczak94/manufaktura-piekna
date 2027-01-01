import { createFileRoute, Link } from "@tanstack/react-router";
import { brand, contact, privacy, seo } from "@/content/siteContent";

export const Route = createFileRoute("/polityka-prywatnosci")({
  head: () => ({
    meta: [
      { title: `${seo.privacyTitle} | ${brand.name}` },
      {
        name: "description",
        content:
          "Zasady przetwarzania danych osobowych i publikacji zdjęć – Manufaktura spojrzenia i gestu, Poznań.",
      },
      {
        property: "og:title",
        content: "Polityka prywatności | Manufaktura spojrzenia i gestu",
      },
      {
        property: "og:description",
        content: "Zasady przetwarzania danych osobowych i publikacji zdjęć.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${brand.url}/polityka-prywatnosci` }],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <Link to="/" className="eyebrow">
        ← Strona główna
      </Link>
      <h1 className="mt-6 text-5xl">{seo.privacyTitle}</h1>
      <div className="gold-rule mt-5 w-16" aria-hidden />
      <div className="mt-10 space-y-8">
        {privacy.sections.map(([h, t]) => (
          <section key={h}>
            <h2 className="text-2xl">{h}</h2>
            <p className="mt-2 text-muted-foreground">{t}</p>
          </section>
        ))}
        <section>
          <h2 className="text-2xl">{privacy.contactTitle}</h2>
          <a
            href={`mailto:${contact.email}`}
            className="mt-2 inline-block underline"
          >
            {contact.email}
          </a>
        </section>
      </div>
    </main>
  );
}
