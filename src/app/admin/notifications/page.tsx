import type { Metadata } from "next";
import { Suspense } from "react";
import { OutboxActions } from "@/components/admin/campaign-manager";
import { fmtDate } from "@/components/orders/status";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/modules/auth/dal";
import { outboxSummary } from "@/modules/notifications/outbox.service";

export const metadata: Metadata = { title: "Messages" };

async function Body() {
  await requireStaff("marketing.write", "/admin/notifications");
  const s = await outboxSummary();
  return (
    <div className="space-y-8">
      <dl className="grid gap-4 sm:grid-cols-5">
        {["QUEUED", "SENT", "FAILED", "SKIPPED", "PROCESSING"].map((k) => (
          <div key={k} className="border-line bg-surface rounded-lg border p-4">
            <dt className="text-ink-muted text-xs">{k.toLowerCase()}</dt>
            <dd className="font-display text-wine text-2xl">{s.byStatus[k] ?? 0}</dd>
          </div>
        ))}
      </dl>
      <OutboxActions />
      <section>
        <h2 className="font-heading mb-3 text-xl">Failed or skipped</h2>
        <ul className="divide-line border-line bg-surface divide-y rounded-lg border text-sm">
          {s.problems.map((p) => (
            <li key={p.id} className="p-3">
              <strong>{p.template}</strong> to {p.to} · {p.status.toLowerCase()} ·{" "}
              {fmtDate(p.at, true)}
              {p.error ? <span className="text-ink-muted block">{p.error}</span> : null}
            </li>
          ))}
          {s.problems.length === 0 ? (
            <li className="text-ink-muted p-6 text-center">Nothing to report.</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Messages</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Body />
      </Suspense>
    </>
  );
}
