import type { Metadata } from "next";
import { PageEditor } from "@/components/admin/content/page-editor";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "New page" };

export default async function Page() {
  await requireStaff("content.write", "/admin/dashboard");
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">New page</h1>
      <PageEditor />
    </>
  );
}
