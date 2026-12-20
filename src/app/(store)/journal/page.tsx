import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Stagger, StaggerItem } from "@/components/animations/reveal";
import { PageHero } from "@/components/storefront/page-hero";
import { Skeleton } from "@/components/ui/skeleton";
import { listJournalPosts } from "@/modules/cms/pages.service";

export const metadata: Metadata = {
  title: "Journal",
  description: "Style guides and stories from HOUSE OF D'SEEHRA.",
};

async function JournalList() {
  await connection();
  const journalPosts = await listJournalPosts();
  if (journalPosts.length === 0) {
    return (
      <p className="container-page text-ink-muted py-12 text-center">
        No journal stories published yet.
      </p>
    );
  }
  return (
    <Stagger className="container-page grid gap-6 py-12 md:grid-cols-3">
      {journalPosts.map((post) => (
        <StaggerItem key={post.slug}>
          <Link
            href={`/journal/${post.slug}`}
            className="group border-line bg-surface hover:shadow-soft block h-full rounded-lg border p-6 transition-shadow"
          >
            <p className="eyebrow">{post.category}</p>
            <h2 className="font-heading text-ink group-hover:text-wine mt-3 text-xl">
              {post.title}
            </h2>
            <p className="text-ink-muted mt-2 text-sm leading-relaxed">
              {post.excerpt}
            </p>
            <p className="text-ink-muted mt-4 text-xs">{post.readMinutes} min read</p>
          </Link>
        </StaggerItem>
      ))}
    </Stagger>
  );
}

export default function JournalPage() {
  return (
    <>
      <PageHero
        eyebrow="The House"
        title="Journal"
        intro="Style guides and stories from HOUSE OF D'SEEHRA."
        crumbs={[{ label: "Home", href: "/" }, { label: "Journal" }]}
      />
      <Suspense
        fallback={
          <div className="container-page grid gap-6 py-12 md:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-48 w-full rounded-lg" />
            ))}
          </div>
        }
      >
        <JournalList />
      </Suspense>
    </>
  );
}
