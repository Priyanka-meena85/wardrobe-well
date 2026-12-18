"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

export function MfaSetup({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [setup, setSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [code, setCode] = useState("");
  const [recovery, setRecovery] = useState<string[] | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function run<T>(fn: () => Promise<T>, after: (r: T) => void) {
    setBusy(true);
    try {
      after(await fn());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  if (recovery) {
    return (
      <div className="border-line bg-surface space-y-4 rounded-lg border p-5">
        <h2 className="font-heading text-xl">Save your recovery codes</h2>
        <p className="text-ink-muted text-sm">
          Each code works once if you lose your phone. They are shown only now. Store them
          somewhere safe.
        </p>
        <ul className="grid grid-cols-2 gap-2 font-mono text-sm">
          {recovery.map((c) => (
            <li key={c} className="bg-ivory-dark rounded px-3 py-1.5">
              {c}
            </li>
          ))}
        </ul>
        <Button
          onClick={() => {
            setRecovery(null);
            router.refresh();
          }}
        >
          I have saved them
        </Button>
      </div>
    );
  }

  if (enabled) {
    return (
      <form
        className="border-line bg-surface max-w-md space-y-4 rounded-lg border p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void run(
            () =>
              apiFetch("/api/v1/auth/mfa/disable", {
                method: "POST",
                json: { password, code },
              }),
            () => {
              toast.success("Two-step verification is off");
              router.replace("/login");
            },
          );
        }}
      >
        <p className="text-success text-sm font-medium">Two-step verification is on.</p>
        <h2 className="font-heading text-lg">Turn it off</h2>
        <Field id="mfa-pw" label="Password">
          <Input
            id="mfa-pw"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>
        <Field id="mfa-off-code" label="Authentication or recovery code">
          <Input
            id="mfa-off-code"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
        </Field>
        <Button type="submit" variant="outline" disabled={busy}>
          Turn off
        </Button>
      </form>
    );
  }

  if (!setup) {
    return (
      <Button
        disabled={busy}
        onClick={() =>
          run(
            () =>
              apiFetch<{ secret: string; otpauthUri: string }>("/api/v1/auth/mfa/setup", {
                method: "POST",
              }),
            setSetup,
          )
        }
      >
        Set up two-step verification
      </Button>
    );
  }

  return (
    <form
      className="border-line bg-surface max-w-md space-y-4 rounded-lg border p-5"
      onSubmit={(e) => {
        e.preventDefault();
        void run(
          () =>
            apiFetch<{ recoveryCodes: string[] }>("/api/v1/auth/mfa/enable", {
              method: "POST",
              json: { code },
            }),
          (r) => setRecovery(r.recoveryCodes),
        );
      }}
    >
      <p className="text-sm">
        In your authenticator app (Google Authenticator, Authy, 1Password…) choose{" "}
        <strong>Enter a setup key</strong> and type this key:
      </p>
      <p className="bg-ivory-dark rounded px-3 py-2 font-mono text-sm tracking-wider break-all select-all">
        {setup.secret}
      </p>
      <a href={setup.otpauthUri} className="text-wine text-sm underline">
        Open directly in an authenticator app on this device
      </a>
      <Field id="mfa-code" label="Then enter the 6-digit code it shows">
        <Input
          id="mfa-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          required
        />
      </Field>
      <Button type="submit" disabled={busy || code.length !== 6}>
        Turn on
      </Button>
    </form>
  );
}
