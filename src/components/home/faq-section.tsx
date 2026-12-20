import Link from "next/link";
import { connection } from "next/server";
import { Reveal } from "@/components/animations/reveal";
import { Accordion, type AccordionItem } from "@/components/shop/accordion";
import { FaqJsonLd } from "@/components/seo/faq-json-ld";
import { getFaqQaItems } from "@/modules/cms/faq";

export async function FaqSection() {
  await connection();
  let qa;
  try {
    qa = await getFaqQaItems();
  } catch (e) {
    console.error("[home] faq failed", e instanceof Error ? e.message : e);
    return null;
  }
  if (qa.length === 0) return null;

  const items: AccordionItem[] = qa.map((q) => ({ title: q.question, content: q.answer }));

  return (
    <section aria-labelledby="home-faq" className="container-page mt-24">
      <FaqJsonLd items={qa} />
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Client Care</p>
        <h2 id="home-faq" className="font-display text-wine mt-2 text-4xl sm:text-5xl">
          Frequently Asked Questions
        </h2>
      </Reveal>
      <Reveal className="mx-auto mt-10 max-w-2xl">
        <Accordion items={items} />
        <p className="mt-6 text-center text-sm">
          <Link href="/pages/faq" className="text-wine underline underline-offset-4">
            View all FAQs
          </Link>
        </p>
      </Reveal>
    </section>
  );
}
