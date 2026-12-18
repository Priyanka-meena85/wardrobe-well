import type { Metadata } from "next";
import { LogoutAllButton } from "@/components/auth/logout-all-button";
import { MfaSetup } from "@/components/auth/mfa-setup";
import { requireUser } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Sign-in security", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/account/security">) {
  const user = await requireUser("/account/security");
  const sp = await searchParams;
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="font-display text-wine text-4xl">Sign-in security</h1>
      {sp.required ? (
        <p role="alert" className="border-danger text-danger rounded border p-3 text-sm">
          Admin access needs two-step verification. Turn it on to continue.
        </p>
      ) : null}
      <p className="text-ink-muted">
        Add a code from an authenticator app to your password, so a stolen password alone
        cannot open your account.
      </p>
      <MfaSetup enabled={!!user.mfaEnabled} />
      <LogoutAllButton />
    </div>
  );
}
