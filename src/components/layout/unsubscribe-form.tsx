"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";

export function UnsubscribeForm({ token }: { token: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  if (state === "done")
    return (
      <p role="status">
        You have been unsubscribed. You will not receive marketing emails from us.
      </p>
    );
  return (
    <div className="space-y-4">
      <p>Stop marketing emails to this address? Order updates will still reach you.</p>
      <Button
        disabled={state === "busy"}
        onClick={async () => {
          setState("busy");
          try {
            await apiFetch("/api/v1/newsletter/unsubscribe", {
              method: "POST",
              json: { token },
            });
            setState("done");
          } catch {
            setState("error");
          }
        }}
      >
        Unsubscribe
      </Button>
      {state === "error" ? (
        <p role="alert" className="text-danger text-sm">
          That link is not valid. Please try again from the latest email.
        </p>
      ) : null}
    </div>
  );
}
