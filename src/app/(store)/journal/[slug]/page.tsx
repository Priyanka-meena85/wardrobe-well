import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHero } from "@/components/storefront/page-hero";
import { Skeleton } from "@/components/ui/skeleton";
import { getJournalPost, listJournalPosts } from "@/modules/cms/pages.service";

export async function generateStaticParams() {
  const posts = await listJournalPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const post = await getJournalPost((await params).slug);
  return post ? { title: post.seo.title, description: post.seo.description } : {};
}

async function PostContent({
  params,
}: {
  params: PageProps<"/journal/[slug]">["params"];
}) {
  const post = await getJournalPost((await params).slug);
  if (!post) notFound();

  return (
    <>
      <PageHero
        eyebrow={post.category}
        title={post.title}
        intro={post.excerpt}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Journal", href: "/journal" },
          { label: post.title },
        ]}
      />
      <div className="container-page py-12">
        <article className="text-ink max-w-2xl space-y-5 text-lg leading-relaxed">
          {post.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </article>
      </div>
    </>
  );
}

export default function JournalPostPage({ params }: PageProps<"/journal/[slug]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <PostContent params={params} />
    </Suspense>
  );
}
