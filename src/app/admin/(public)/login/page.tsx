import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { safeRedirectPath } from "@/lib/utils";

export const metadata: Metadata = { title: "Staff sign in" };

async function StaffLoginForm({
  searchParams,
}: {
  searchParams: PageProps<"/admin/login">["searchParams"];
}) {
  const { next } = await searchParams;
  const target = typeof next === "string" ? safeRedirectPath(next, "") : "";
  return <AuthForm mode="login" portal="staff" next={target || undefined} />;
}

export default function AdminLoginPage(props: PageProps<"/admin/login">) {
  return (
    <>
      <h1 className="font-heading text-ink mb-6 text-2xl">Staff sign in</h1>
      <Suspense fallback={<AuthForm mode="login" portal="staff" />}>
        <StaffLoginForm searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
