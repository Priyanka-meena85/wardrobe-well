import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { safeRedirectPath } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in" };

async function LoginForm({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const { next } = await searchParams;
  const target = typeof next === "string" ? safeRedirectPath(next, "") : "";
  return <AuthForm mode="login" next={target || undefined} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <>
      <h1 className="font-heading text-ink mb-6 text-2xl">Sign in</h1>
      <Suspense fallback={<AuthForm mode="login" />}>
        <LoginForm searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
