import type { FitSummary } from "@/modules/catalogue/types";

const MIN_RESPONSES = 3;

/** A sizing-confidence signal built from real review data; hidden until enough customers have answered. */
export function FitConfidence({ summary }: { summary: FitSummary }) {
  if (summary.total < MIN_RESPONSES) return null;
  const pct = (n: number) => Math.round((n / summary.total) * 100);
  const bars = [
    { label: "Runs small", value: pct(summary.small) },
    { label: "True to size", value: pct(summary.trueToSize) },
    { label: "Runs large", value: pct(summary.large) },
  ];
  const lean = bars.reduce((a, b) => (b.value > a.value ? b : a));

  return (
    <div className="border-line bg-surface rounded-md border p-4">
      <p className="text-sm font-medium">
        {lean.label === "True to size"
          ? `${lean.value}% of reviewers say this fits true to size`
          : `${lean.value}% of reviewers say this ${lean.label.toLowerCase()}`}
      </p>
      <div className="mt-3 space-y-1.5">
        {bars.map((b) => (
          <div key={b.label} className="flex items-center gap-2 text-xs">
            <span className="text-ink-muted w-24 shrink-0">{b.label}</span>
            <span className="bg-ivory-dark h-1.5 flex-1 overflow-hidden rounded-full">
              <span
                className="bg-wine block h-full rounded-full"
                style={{ width: `${b.value}%` }}
              />
            </span>
            <span className="text-ink-muted w-9 shrink-0 text-right">{b.value}%</span>
          </div>
        ))}
      </div>
      <p className="text-ink-muted mt-2 text-xs">
        Based on {summary.total} customer {summary.total === 1 ? "response" : "responses"}.
      </p>
    </div>
  );
}
