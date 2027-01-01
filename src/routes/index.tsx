import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import {
  Studio,
  Certificates,
  HowItWorks,
  Hero,
} from "@/components/site/Sections";
import { Portfolio } from "@/components/site/Portfolio";
import { Booking } from "@/components/site/Booking";
import { Footer } from "@/components/site/Contact";
import { OnlineBookingSection, PricingSection } from "@/components/site/Later";
import {
  SHOW_BOOKING,
  SHOW_PRICING,
  heroPhoto,
  brand,
  contact,
  seo,
  services,
} from "@/content/siteContent";

const { title, description } = seo;
const businessId = `${brand.url}/#firma`;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      url: brand.url,
      name: brand.name,
      inLanguage: "pl",
      publisher: { "@id": businessId },
    },
    {
      "@type": "HealthAndBeautyBusiness",
      "@id": businessId,
      name: brand.name,
      url: brand.url,
      email: contact.email,
      description,
      image: new URL(brand.logo, brand.url).href,
      areaServed: { "@type": "City", name: brand.city },
      sameAs: contact.socialLinks.map(({ url }) => url),
    },
    ...services.flatMap(({ key, items }) =>
      items.map((name) => ({
        "@type": "Service",
        name,
        url: `${brand.url}/#uslugi-${key}`,
        areaServed: { "@type": "City", name: brand.city },
        provider: { "@id": businessId },
      })),
    ),
  ],
};

export const Route = createFileRoute("/")({
  headers: () => ({
    Link: '</sitemap.xml>; rel="sitemap", </llms.txt>; rel="alternate"; type="text/plain"',
  }),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: brand.url },
      {
        rel: "preload",
        as: "image",
        imageSrcSet: heroPhoto.srcSet,
        imageSizes: heroPhoto.sizes,
      },
    ],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(jsonLd) },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="manufaktura">
      <a
        href="#powitanie"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Przejdź do treści
      </a>
      <div id="top">
        <Header />
        <Hero />
      </div>
      <main id="main">
        <Studio />
        <Certificates />
        {SHOW_PRICING && <PricingSection />}
        <Portfolio />
        <HowItWorks />
        {SHOW_BOOKING ? <OnlineBookingSection /> : <Booking />}
      </main>
      <Footer />
    </div>
  );
}
