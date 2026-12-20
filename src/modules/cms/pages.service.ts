import "server-only";
import { connectToDatabase } from "@/lib/db/mongoose";
import { HeroSlideModel, InfoPageModel, JournalPostModel } from "@/models";
import type { HeroSlide, InfoPage, JournalPost } from "./types";

function toInfoPage(doc: {
  slug: string;
  title: string;
  eyebrow: string;
  intro: string;
  sections: { heading?: string | null; paragraphs: string[]; bullets?: string[] | null }[];
  status: "published" | "draft";
  seo?: { title?: string | null; description?: string | null } | null;
}): InfoPage {
  return {
    slug: doc.slug,
    title: doc.title,
    eyebrow: doc.eyebrow,
    intro: doc.intro,
    status: doc.status,
    sections: doc.sections.map((s) => ({
      heading: s.heading ?? undefined,
      paragraphs: s.paragraphs,
      bullets: s.bullets ?? undefined,
    })),
    seo: { title: doc.seo?.title ?? doc.title, description: doc.seo?.description ?? doc.intro },
  };
}

function toJournalPost(doc: {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readMinutes: number;
  paragraphs: string[];
  seo?: { title?: string | null; description?: string | null } | null;
}): JournalPost {
  return {
    slug: doc.slug,
    title: doc.title,
    excerpt: doc.excerpt,
    category: doc.category,
    readMinutes: doc.readMinutes,
    paragraphs: doc.paragraphs,
    seo: { title: doc.seo?.title ?? doc.title, description: doc.seo?.description ?? doc.excerpt },
  };
}

/** Every info page, including drafts (draft pages render with a notice banner). */
export async function listInfoPages(): Promise<InfoPage[]> {
  await connectToDatabase();
  const rows = await InfoPageModel.find().sort({ slug: 1 }).lean();
  return rows.map(toInfoPage);
}

export async function getInfoPage(slug: string): Promise<InfoPage | null> {
  await connectToDatabase();
  const doc = await InfoPageModel.findOne({ slug }).lean();
  return doc ? toInfoPage(doc) : null;
}

export async function listJournalPosts(): Promise<JournalPost[]> {
  await connectToDatabase();
  const rows = await JournalPostModel.find({ status: "published" })
    .sort({ createdAt: -1 })
    .lean();
  return rows.map(toJournalPost);
}

export async function getJournalPost(slug: string): Promise<JournalPost | null> {
  await connectToDatabase();
  const doc = await JournalPostModel.findOne({ slug, status: "published" }).lean();
  return doc ? toJournalPost(doc) : null;
}

export async function listHeroSlides(): Promise<HeroSlide[]> {
  await connectToDatabase();
  const rows = await HeroSlideModel.find({ status: "active" }).sort({ sortOrder: 1 }).lean();
  return rows.map((s) => ({
    id: String(s._id),
    imagePublicId: s.imagePublicId,
    alt: s.alt,
    eyebrow: s.eyebrow ?? undefined,
    title: s.title,
    subtitle: s.subtitle ?? undefined,
    primaryCta: s.primaryCta?.label && s.primaryCta?.href ? { label: s.primaryCta.label, href: s.primaryCta.href } : undefined,
    secondaryCta:
      s.secondaryCta?.label && s.secondaryCta?.href
        ? { label: s.secondaryCta.label, href: s.secondaryCta.href }
        : undefined,
  }));
}
