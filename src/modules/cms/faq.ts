import { getInfoPage } from "./pages.service";

/** Rephrases the FAQ page's section headings as questions; answers stay verbatim. */
const QUESTIONS: Record<string, string> = {
  "Sizing and fit": "How do I choose the right size?",
  "Orders and payment": "What payment methods do you accept?",
  "Delivery and returns": "What are your delivery and return policies?",
  "Fabric care": "How do I care for the fabric?",
};

export type FaqQaItem = { question: string; answer: string };

/** Q&A pairs for the FAQ page's content, shared by its on-page accordion and its structured data. */
export async function getFaqQaItems(): Promise<FaqQaItem[]> {
  const faq = await getInfoPage("faq");
  if (!faq) return [];
  return faq.sections.map((s) => ({
    question: s.heading ? (QUESTIONS[s.heading] ?? `${s.heading}?`) : faq.title,
    answer: s.paragraphs.join(" "),
  }));
}
