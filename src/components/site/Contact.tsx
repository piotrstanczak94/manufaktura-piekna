import { Link } from "@tanstack/react-router";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { brand, contact, seo } from "@/content/siteContent";
import { Wordmark } from "./Header";

export function Footer() {
  return (
    <footer id="kontakt">
      <div className="wrap">
        <div className="reach">
          <div>
            <h2>{contact.title}</h2>
            <p>{contact.intro}</p>
          </div>
          <div>
            <a className="email" href={"mailto:" + contact.email}>
              {contact.email}
              <ArrowUpRight aria-hidden />
            </a>
            <div className="social">
              {contact.socialLinks.map((s) => (
                <a key={s.label} href={s.url}>
                  {s.label}
                  <ArrowUpRight aria-hidden />
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className="bottom">
          <Wordmark />
          <span>
            © {new Date().getFullYear()} {brand.name}
          </span>
          <Link to="/polityka-prywatnosci">{seo.privacyTitle}</Link>
          <a href="#top" aria-label="Wróć na górę">
            <ArrowUp />
          </a>
        </div>
      </div>
    </footer>
  );
}
