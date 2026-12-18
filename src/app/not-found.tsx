import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="font-display text-wine mt-3 text-6xl">Page not found</h1>
      <p className="text-ink-muted mt-3 max-w-md">
        The page you are looking for has moved or does not exist.
      </p>
      <ButtonLink href="/" className="mt-8">
        Back to home
      </ButtonLink>
    </main>
  );
}
