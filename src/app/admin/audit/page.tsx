import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { fmtDate } from "@/components/orders/status";
import { Skeleton } from "@/components/ui/skeleton";
import { listAudit } from "@/modules/admin/audit.service";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Audit log" };

async function Log({ searchParams }: Pick<PageProps<"/admin/audit">, "searchParams">) {
  await requireStaff("audit.read", "/admin/audit");
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const page = Math.max(1, Number(str("page")) || 1);
  const r = await listAudit({ entityType: str("entityType"), actor: str("actor"), page });
  return (
    <div className="space-y-6">
      <form role="search" className="flex flex-wrap gap-3">
        <select
          name="entityType"
          defaultValue={str("entityType") ?? ""}
          aria-label="Type"
          className="border-line bg-surface h-11 rounded-md border px-3 text-sm"
        >
          <option value="">All types</option>
          {["order", "return", "user", "role", "purchaseOrder"].map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <input
          name="actor"
          defaultValue={str("actor")}
          placeholder="Actor email"
          aria-label="Actor email"
          className="border-line bg-surface h-11 rounded-md border px-3 text-sm"
        />
        <button className="bg-wine text-ivory h-11 rounded-md px-5 text-sm">
          Filter
        </button>
      </form>
      <ul className="divide-line border-line bg-surface divide-y rounded-lg border text-sm">
        {r.items.map((i) => (
          <li key={i.id} className="flex flex-wrap justify-between gap-3 p-4">
            <span>
              <strong>{i.action}</strong>{" "}
              <span className="text-ink-muted">{i.summary}</span>
              <span className="text-ink-muted block text-xs">
                {i.entityType} {i.entityId}
              </span>
            </span>
            <span className="text-ink-muted text-right text-xs">
              {i.actorEmail}
              <br />
              {fmtDate(i.at, true)}
            </span>
          </li>
        ))}
        {r.items.length === 0 ? (
          <li className="text-ink-muted p-8 text-center">Nothing recorded yet.</li>
        ) : null}
      </ul>
      {r.total > page * r.pageSize ? (
        <Link
          className="text-wine underline"
          href={`/admin/audit?${new URLSearchParams({ ...(str("entityType") ? { entityType: str("entityType")! } : {}), ...(str("actor") ? { actor: str("actor")! } : {}), page: String(page + 1) })}`}
        >
          Older entries
        </Link>
      ) : null}
    </div>
  );
}

export default function Page(props: PageProps<"/admin/audit">) {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Audit log</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Log searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
