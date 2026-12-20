import Image from "next/image";
import { Parallax } from "@/components/animations/parallax";
import { Reveal } from "@/components/animations/reveal";
import { Breadcrumb, type Crumb } from "@/components/ui/breadcrumb";

export function PageHero({
  eyebrow,
  title,
  intro,
  crumbs,
  image,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  crumbs: Crumb[];
  /** Local path under /public, e.g. "/images/site/cat-sarees.jpg". Adds a soft backdrop. */
  image?: string;
}) {
  return (
    <section className="border-line from-ivory-dark to-ivory relative overflow-hidden border-b bg-gradient-to-b">
      {image ? (
        <>
          <Parallax className="absolute inset-0" distance={30}>
            <Image
              src={image}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover opacity-[0.14]"
            />
          </Parallax>
          <div
            aria-hidden
            className="from-ivory via-ivory/85 absolute inset-0 bg-gradient-to-t to-transparent"
          />
          <div
            aria-hidden
            className="bg-gold/25 absolute -top-20 -right-20 size-72 rounded-full blur-3xl"
          />
          <div
            aria-hidden
            className="bg-wine/10 absolute -bottom-24 -left-16 size-72 rounded-full blur-3xl"
          />
        </>
      ) : null}
      <div className="container-page relative py-12 sm:py-16">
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
