import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Reveal } from "@/components/animations/reveal";
import { FaqJsonLd } from "@/components/seo/faq-json-ld";
import { PageHero } from "@/components/storefront/page-hero";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/config/site";
import { getInfoPage, listInfoPages } from "@/modules/cms/pages.service";
import { getFaqQaItems } from "@/modules/cms/faq";

export async function generateStaticParams() {
  const pages = await listInfoPages();
  return pages.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/pages/[slug]">): Promise<Metadata> {
  const page = await getInfoPage((await params).slug);
  return page ? { title: page.seo.title, description: page.seo.description } : {};
}

async function InfoContent({ params }: { params: PageProps<"/pages/[slug]">["params"] }) {
  const page = await getInfoPage((await params).slug);
  if (!page) notFound();

  return (
    <>
      {page.slug === "faq" ? <FaqJsonLd items={await getFaqQaItems()} /> : null}
      <PageHero
        eyebrow={page.eyebrow}
        title={page.title}
        intro={page.intro}
        crumbs={[{ label: "Home", href: "/" }, { label: page.title }]}
      />
      <div className="container-page max-w-3xl space-y-10 py-12">
        {page.status === "draft" ? (
          <p
            role="note"
            className="border-gold/50 bg-gold-light/30 text-ink rounded-md border px-4 py-3 text-sm"
          >
            Draft: this policy is being finalised and will be confirmed before launch.
          </p>
        ) : null}
        {page.sections.map((s, i) => (
          <Reveal key={s.heading ?? i}>
            <section>
              {s.heading ? (
                <h2 className="font-heading text-wine text-2xl">{s.heading}</h2>
              ) : null}
              <div className="text-ink mt-3 space-y-4 leading-relaxed">
                {s.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {s.bullets ? (
                  <ul className="text-ink-muted list-disc space-y-1.5 pl-5">
                    {s.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </section>
          </Reveal>
        ))}
        {page.slug === "contact" ? (
          <a
            className="text-wine inline-block underline underline-offset-4"
            href={`mailto:${siteConfig.supportEmail}`}
          >
            {siteConfig.supportEmail}
          </a>
        ) : null}
      </div>
    </>
  );
}

export default function InfoPageRoute({ params }: PageProps<"/pages/[slug]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <InfoContent params={params} />
    </Suspense>
  );
}
