import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageEditor } from "@/components/admin/content/page-editor";
import { connectToDatabase } from "@/lib/db/mongoose";
import { InfoPageModel } from "@/models";
import { requireStaff } from "@/modules/auth/dal";
import { toObjectId } from "@/modules/catalogue/catalogue.service";

export const metadata: Metadata = { title: "Edit page" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("content.write", "/admin/dashboard");
  const { id } = await params;
  await connectToDatabase();
  const doc = await InfoPageModel.findById(toObjectId(id)).lean();
  if (!doc) notFound();

  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Edit page</h1>
      <PageEditor
        initial={{
          id: String(doc._id),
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
          seo: { title: doc.seo?.title ?? undefined, description: doc.seo?.description ?? undefined },
        }}
      />
    </>
  );
}
