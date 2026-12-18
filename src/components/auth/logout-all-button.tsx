"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

export function LogoutAllButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <div className="border-line bg-surface rounded-lg border p-5">
      <h2 className="font-heading text-wine text-lg">Active sessions</h2>
      <p className="text-ink-muted mt-1 text-sm">
        Sign out on every browser and device where your account is currently signed in.
      </p>
      <Button
        type="button"
        variant="outline"
        className="mt-4"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await apiFetch("/api/v1/auth/logout-all", { method: "POST" });
            toast.success("Signed out from all devices");
            router.push("/login");
            router.refresh();
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not sign out");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Signing out…" : "Log out of all sessions"}
      </Button>
    </div>
  );
}
