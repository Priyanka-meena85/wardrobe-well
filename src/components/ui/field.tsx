import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "border-line bg-surface text-ink placeholder:text-ink-muted/70 focus-visible:border-wine aria-[invalid=true]:border-danger h-11 w-full rounded-md border px-3 text-sm disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "border-line bg-surface text-ink placeholder:text-ink-muted/70 focus-visible:border-wine aria-[invalid=true]:border-danger w-full rounded-md border px-3 py-2 text-sm disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      className={cn("text-ink mb-1.5 block text-sm font-medium", className)}
      {...props}
    />
  );
}

/** Label + control + error, wired for assistive tech via the supplied id. */
export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-danger mt-1.5 text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}
