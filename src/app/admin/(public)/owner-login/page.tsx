import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { safeRedirectPath } from "@/lib/utils";

export const metadata: Metadata = { title: "Owner sign in" };

async function OwnerLoginForm({
  searchParams,
}: {
  searchParams: PageProps<"/admin/owner-login">["searchParams"];
}) {
  const { next } = await searchParams;
  const target = typeof next === "string" ? safeRedirectPath(next, "") : "";
  return <AuthForm mode="login" portal="owner" next={target || undefined} />;
}

export default function OwnerLoginPage(props: PageProps<"/admin/owner-login">) {
  return (
    <>
      <h1 className="font-heading text-ink mb-6 text-2xl">Owner sign in</h1>
      <Suspense fallback={<AuthForm mode="login" portal="owner" />}>
        <OwnerLoginForm searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
