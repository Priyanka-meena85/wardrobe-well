import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="font-heading text-ink mb-6 text-2xl">Create your account</h1>
      <AuthForm mode="register" />
    </>
  );
}
