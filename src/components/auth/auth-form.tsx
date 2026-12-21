"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { track } from "@/lib/analytics/analytics";
import { useCartStore } from "@/stores/cart-store";
import { toast } from "@/stores/toast-store";
import { loginSchema, registerSchema } from "@/modules/auth/schemas";
import { safeRedirectPath } from "@/lib/utils";

type Mode = "login" | "register";
type Portal = "staff" | "owner";

type FormValues = { name?: string; email: string; password: string; code?: string };

export function AuthForm({
  mode,
  next,
  portal,
}: {
  mode: Mode;
  next?: string;
  portal?: Portal;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [needCode, setNeedCode] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const isRegister = mode === "register";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(isRegister ? registerSchema : loginSchema) as never,
    defaultValues: { name: "", email: "", password: "", code: "" },
  });

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    setServerError(null);
    try {
      const res = await fetch(`/api/v1/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, next, portal }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        if (body?.error?.code === "MFA_REQUIRED") {
          setNeedCode(true);
          return;
        }
        const msg =
          body?.error?.message ??
          (res.status >= 500
            ? "Server error while connecting to the database. Please try again shortly."
            : "Something went wrong. Please try again.");
        setServerError(msg);
        toast.error(msg);
        return;
      }
      if (isRegister) track("sign_up", { method: "email" });
      void useCartStore.getState().refresh();
      router.replace(
        safeRedirectPath(body?.data?.redirectTo, portal ? "/admin/dashboard" : "/account"),
      );
      router.refresh();
    } catch {
      const msg = "Network error. Check your connection and try again.";
      setServerError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      method="post"
      noValidate
      className="space-y-5"
    >
      {isRegister ? (
        <Field id="name" label="Full name" error={errors.name?.message}>
          <Input
            id="name"
            autoComplete="name"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
        </Field>
      ) : null}
      <Field id="email" label="Email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          {...register("email")}
        />
      </Field>
      <Field id="password" label="Password" error={errors.password?.message}>
        <Input
          id="password"
          type="password"
          autoComplete={isRegister ? "new-password" : "current-password"}
          aria-invalid={!!errors.password}
          {...register("password")}
        />
      </Field>
      {needCode && !isRegister ? (
        <Field id="code" label="Authentication code">
          <Input
            id="code"
            autoComplete="one-time-code"
            inputMode="text"
            autoFocus
            placeholder="6-digit code or recovery code"
            {...register("code")}
          />
          <p className="text-ink-muted mt-1 text-xs">
            Open your authenticator app. Lost your phone? Use one of your recovery codes.
          </p>
        </Field>
      ) : null}
      {serverError ? (
        <p
          role="alert"
          className="border-danger/30 bg-danger/10 text-danger rounded-md border px-3 py-2 text-sm"
        >
          {serverError}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {submitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
      </Button>
      {portal ? null : (
        <p className="text-ink-muted text-center text-sm">
          {isRegister ? (
            <>
              Already have an account?{" "}
              <Link
                href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
                className="text-wine underline-offset-4 hover:underline"
              >
                Sign in
              </Link>
            </>
          ) : (
            <>
              New to HOUSE OF D&apos;SEEHRA?{" "}
              <Link
                href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
                className="text-wine underline-offset-4 hover:underline"
              >
                Create an account
              </Link>
            </>
          )}
        </p>
      )}
    </form>
  );
}
