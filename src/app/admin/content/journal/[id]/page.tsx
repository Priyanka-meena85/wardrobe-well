import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JournalEditor } from "@/components/admin/content/journal-editor";
import { connectToDatabase } from "@/lib/db/mongoose";
import { JournalPostModel } from "@/models";
import { requireStaff } from "@/modules/auth/dal";
import { toObjectId } from "@/modules/catalogue/catalogue.service";

export const metadata: Metadata = { title: "Edit journal post" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("content.write", "/admin/dashboard");
  const { id } = await params;
  await connectToDatabase();
  const doc = await JournalPostModel.findById(toObjectId(id)).lean();
  if (!doc) notFound();

  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Edit journal post</h1>
      <JournalEditor
        initial={{
          id: String(doc._id),
          slug: doc.slug,
          title: doc.title,
          excerpt: doc.excerpt,
          category: doc.category,
          readMinutes: doc.readMinutes,
          paragraphs: doc.paragraphs,
          status: doc.status,
          seo: { title: doc.seo?.title ?? undefined, description: doc.seo?.description ?? undefined },
        }}
      />
    </>
  );
}
