"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";

/** "Email me when it is back": one address, one item, one email when it returns. */
export function BackInStock({ variantId }: { variantId: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  if (state === "done") {
    return (
      <p role="status" className="text-sm">
        Thank you. We will email you once it is back.
      </p>
    );
  }
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        setError(null);
        try {
          await apiFetch("/api/v1/back-in-stock", {
            method: "POST",
            json: { variantId, email },
          });
          setState("done");
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not save");
          setState("idle");
        }
      }}
    >
      <label htmlFor="bis-email" className="block text-sm font-medium">
        Email me when it is back
      </label>
      <div className="flex gap-2">
        <Input
          id="bis-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
        <Button type="submit" variant="outline" disabled={state === "busy"}>
          Notify me
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}
    </form>
  );
}
