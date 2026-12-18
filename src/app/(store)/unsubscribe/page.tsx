import type { Metadata } from "next";
import { Suspense } from "react";
import { UnsubscribeForm } from "@/components/layout/unsubscribe-form";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

async function Body({ searchParams }: Pick<PageProps<"/unsubscribe">, "searchParams">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  if (!/^[a-f0-9]{48}$/.test(token)) return <p>This unsubscribe link is not valid.</p>;
  return <UnsubscribeForm token={token} />;
}

export default function Page(props: PageProps<"/unsubscribe">) {
  return (
    <div className="container-page max-w-xl py-16">
      <h1 className="font-display text-wine mb-6 text-4xl">Unsubscribe</h1>
      <Suspense fallback={null}>
        <Body searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
