import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { About, Certificates, Faq, HowItWorks, Hero, Rules, Services } from "@/components/site/Sections";
import { Portfolio } from "@/components/site/Portfolio";
import { Booking } from "@/components/site/Booking";
import { Contact, Footer } from "@/components/site/Contact";
import { OnlineBookingSection, PricingSection } from "@/components/site/Later";
import { SHOW_BOOKING, SHOW_PRICING, brand, contact } from "@/content/siteContent";

const title = "Modelki do stylizacji paznokci i rzęs – Poznań | Manufaktura spojrzenia i gestu";
const description =
  "Szukam modelek: stylizacja paznokci Poznań (hybryda, żel, przedłużanie) i przedłużanie rzęs Poznań. Ciepła atmosfera, symboliczna opłata za materiały.";

// Uproszczone dane strukturalne – bez adresu (jeszcze nieznany)
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "HealthAndBeautyBusiness",
  name: brand.name,
  url: brand.url,
  email: contact.email,
  description,
  areaServed: { "@type": "City", name: "Poznań" },
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: brand.url }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(jsonLd) }],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">
        Przejdź do treści
      </a>
      <Header />
      <main id="main">
        <Hero />
        <About />
        <Certificates />
        <Services />
        {SHOW_PRICING && <PricingSection />}
        <Portfolio />
        <HowItWorks />
        <Rules />
        {SHOW_BOOKING ? <OnlineBookingSection /> : <Booking />}
        <Faq />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
