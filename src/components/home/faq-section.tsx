import Link from "next/link";
import { Reveal } from "@/components/animations/reveal";
import { Accordion, type AccordionItem } from "@/components/shop/accordion";
import { getInfoPage } from "@/modules/cms/content";

/** Rephrases the FAQ page's section headings as questions; answers stay verbatim. */
const QUESTIONS: Record<string, string> = {
  "Sizing and fit": "How do I choose the right size?",
  "Orders and payment": "What payment methods do you accept?",
  "Delivery and returns": "What are your delivery and return policies?",
  "Fabric care": "How do I care for the fabric?",
};

export function FaqSection() {
  const faq = getInfoPage("faq");
  if (!faq) return null;

  const items: AccordionItem[] = faq.sections.map((s) => ({
    title: s.heading ? (QUESTIONS[s.heading] ?? `${s.heading}?`) : faq.title,
    content: s.paragraphs.join(" "),
  }));

  return (
    <section aria-labelledby="home-faq" className="container-page mt-24">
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
