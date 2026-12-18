import { Reveal } from "@/components/animations/reveal";
import { Breadcrumb, type Crumb } from "@/components/ui/breadcrumb";

export function PageHero({
  eyebrow,
  title,
  intro,
  crumbs,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  crumbs: Crumb[];
}) {
  return (
    <section className="border-line from-ivory-dark to-ivory border-b bg-gradient-to-b">
      <div className="container-page py-12 sm:py-16">
        <Breadcrumb items={crumbs} />
        <Reveal className="mt-6 max-w-3xl">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="font-display text-wine mt-2 text-5xl font-medium sm:text-6xl">
            {title}
          </h1>
          {intro ? (
            <p className="text-ink-muted mt-4 text-lg leading-relaxed">{intro}</p>
          ) : null}
        </Reveal>
      </div>
    </section>
  );
}
