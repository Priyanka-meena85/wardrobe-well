export type Seo = { title: string; description: string };

export type CategoryContent = {
  slug: string;
  name: string;
  tagline: string;
  intro: string;
  /** Sub-categories become filter links once the catalogue exists (Milestone 3). */
  subcategories: string[];
  seo: Seo;
};

export type CollectionContent = {
  slug: string;
  name: string;
  eyebrow: string;
  intro: string;
  story: string[];
  seo: Seo;
};

export type PageSection = { heading?: string; paragraphs: string[]; bullets?: string[] };

export type InfoPage = {
  slug: string;
  title: string;
  eyebrow: string;
  intro: string;
  sections: PageSection[];
  /** Policy copy is a business decision; draft pages show a notice until confirmed. */
  status: "published" | "draft";
  seo: Seo;
};

export type JournalPost = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readMinutes: number;
  paragraphs: string[];
  seo: Seo;
};

export type HeroCta = { label: string; href: string };

export type HeroSlide = {
  id: string;
  imagePublicId: string;
  alt: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  primaryCta?: HeroCta;
  secondaryCta?: HeroCta;
};
