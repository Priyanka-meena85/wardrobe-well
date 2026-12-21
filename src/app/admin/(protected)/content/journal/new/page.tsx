import type { Metadata } from "next";
import { JournalEditor } from "@/components/admin/content/journal-editor";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "New journal post" };

export default async function Page() {
  await requireStaff("content.write", "/admin/dashboard");
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">New journal post</h1>
      <JournalEditor />
    </>
  );
}
