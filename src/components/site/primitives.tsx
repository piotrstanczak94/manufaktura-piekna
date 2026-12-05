// Małe, wspólne klocki: animacja przy przewijaniu, nagłówek sekcji, placeholder zdjęcia.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Delikatne pojawienie się elementu przy przewijaniu. */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} data-visible={visible} className={cn("reveal", className)} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <Reveal className="mx-auto mb-12 max-w-2xl text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 text-4xl sm:text-5xl">{title}</h2>
      <div className="gold-rule mx-auto mt-5 w-16" aria-hidden />
      {intro && <p className="mt-5 text-muted-foreground">{intro}</p>}
    </Reveal>
  );
}

export function Section({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("px-5 py-20 sm:py-28", className)}>
      <div className="mx-auto max-w-6xl">{children}</div>
    </section>
  );
}

/** Zdjęcie lub wyraźnie oznaczony placeholder, gdy brak pliku. */
export function Photo({ src, alt, label, className }: { src?: string | undefined; alt: string; label: string; className?: string }) {
  if (src) {
    return <img src={src} alt={alt} loading="lazy" decoding="async" className={cn("size-full object-cover", className)} />;
  }
  return (
    <div
      role="img"
      aria-label={`${alt} (miejsce na zdjęcie)`}
      className={cn("flex size-full flex-col items-center justify-center gap-2 bg-secondary p-4 text-center", className)}
    >
      <ImageIcon className="size-6 text-gold-deep" aria-hidden />
      <span className="eyebrow !tracking-[0.2em]">Placeholder</span>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}
