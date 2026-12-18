import { Reveal, Stagger, StaggerItem } from "@/components/animations/reveal";

/** Demonstration content: replace with genuine customer reviews as they are collected. */
const ITEMS = [
  {
    quote:
      "The Banarasi saree arrived beautifully packed and the zari work is even finer in person. I wore it to my cousin’s wedding and got compliments all evening.",
    name: "Priya S.",
    city: "Jaipur",
    item: "Noor-e-Zari Banarasi Silk Saree",
  },
  {
    quote:
      "I was unsure about ordering a kurta set online, but the size guide was spot on. The chikankari is delicate and the fabric is genuinely breathable.",
    name: "Ananya R.",
    city: "Pune",
    item: "Zoya Chikankari Kurta Set",
  },
  {
    quote:
      "Ordered my sangeet lehenga made to measure. The team checked my measurements twice and the fit was perfect. Delivery was on the date they promised.",
    name: "Meera K.",
    city: "Bengaluru",
    item: "Saanvi Sequin Sangeet Lehenga",
  },
];

export function Testimonials() {
  return (
    <section aria-labelledby="voices" className="container-page mt-24">
      <Reveal className="text-center">
        <p className="eyebrow">Client voices</p>
        <h2 id="voices" className="font-display text-wine mt-2 text-4xl sm:text-5xl">
          Loved by those who wear us
        </h2>
        <p className="text-ink-muted mt-3 text-xs">
          Demonstration content, shown until genuine customer reviews are collected.
        </p>
      </Reveal>
      <Stagger className="mt-10 grid gap-6 md:grid-cols-3">
        {ITEMS.map((t) => (
          <StaggerItem key={t.name}>
            <figure className="border-line bg-surface h-full rounded-md border p-7">
              <p aria-label="5 out of 5 stars" className="text-gold-dark tracking-widest">
                ★★★★★
              </p>
              <blockquote className="font-display text-ink mt-4 text-xl leading-snug">
                “{t.quote}”
              </blockquote>
              <figcaption className="text-ink-muted mt-5 text-sm">
                <span className="text-ink font-medium">{t.name}</span>, {t.city}
                <span className="block text-xs">{t.item}</span>
              </figcaption>
            </figure>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
