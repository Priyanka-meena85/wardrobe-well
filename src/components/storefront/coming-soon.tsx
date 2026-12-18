import { ButtonLink } from "@/components/ui/button";

export function ComingSoon({ title, message }: { title: string; message: string }) {
  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <p className="eyebrow">Coming soon</p>
      <h1 className="font-display text-wine mt-3 text-5xl">{title}</h1>
      <p className="text-ink-muted mt-3 max-w-md">{message}</p>
      <ButtonLink href="/" className="mt-8">
        Continue exploring
      </ButtonLink>
    </div>
  );
}
