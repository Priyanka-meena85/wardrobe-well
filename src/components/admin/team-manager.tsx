"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

export type RoleRow = {
  id: string;
  key: string;
  label: string;
  permissions: string[];
  isSystem: boolean;
};
export type StaffRow = {
  id: string;
  name: string;
  email: string;
  status: string;
  roleIds: string[];
  roles: string[];
};

function useDo() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return {
    busy,
    async run(fn: () => Promise<unknown>, done: string) {
      setBusy(true);
      try {
        await fn();
        toast.success(done);
        router.refresh();
        return true;
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Action failed");
        return false;
      } finally {
        setBusy(false);
      }
    },
  };
}

export function StaffManager({
  staff,
  roles,
  meId,
}: {
  staff: StaffRow[];
  roles: RoleRow[];
  meId: string;
}) {
  const { busy, run } = useDo();
  const [f, setF] = useState({
    name: "",
    email: "",
    password: "",
    roleId: roles[0]?.id ?? "",
  });
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [newPass, setNewPass] = useState("");

  return (
    <div className="space-y-10">
      <form
        className="border-line bg-surface grid gap-4 rounded-lg border p-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run(
            () =>
              apiFetch("/api/v1/admin/staff", {
                method: "POST",
                json: {
                  name: f.name,
                  email: f.email,
                  password: f.password,
                  roleIds: [f.roleId],
                },
              }),
            "Staff account created",
          ).then((ok) => ok && setF({ ...f, name: "", email: "", password: "" }));
        }}
      >
        <h2 className="font-heading text-xl sm:col-span-2">Add a team member</h2>
        <Field id="st-name" label="Name">
          <Input
            id="st-name"
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            required
          />
        </Field>
        <Field id="st-email" label="Email">
          <Input
            id="st-email"
            type="email"
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
            required
          />
        </Field>
        <Field id="st-pass" label="Starting password (share it privately)">
          <Input
            id="st-pass"
            type="password"
            autoComplete="new-password"
            value={f.password}
            onChange={(e) => setF({ ...f, password: e.target.value })}
            required
          />
        </Field>
        <Field id="st-role" label="Role">
          <select
            id="st-role"
            className="border-line bg-surface h-11 w-full rounded-md border px-3 text-sm"
            value={f.roleId}
            onChange={(e) => setF({ ...f, roleId: e.target.value })}
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={busy}>
            Create account
          </Button>
        </div>
      </form>

      <ul className="divide-line border-line bg-surface divide-y rounded-lg border">
        {staff.map((s) => (
          <li key={s.id} className="space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium">
                  {s.name}{" "}
                  {s.id === meId ? (
                    <span className="text-ink-muted text-xs">(you)</span>
                  ) : null}
                </p>
                <p className="text-ink-muted text-sm">
                  {s.email} · {s.roles.join(", ")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {s.status !== "ACTIVE" ? (
                  <Badge tone="danger">{s.status.toLowerCase()}</Badge>
                ) : null}
                {s.id !== meId ? (
                  <>
                    <select
                      aria-label={`Role for ${s.name}`}
                      className="border-line bg-surface h-9 rounded-md border px-2 text-sm"
                      value={s.roleIds[0] ?? ""}
                      disabled={busy}
                      onChange={(e) =>
                        run(
                          () =>
                            apiFetch(`/api/v1/admin/staff/${s.id}`, {
                              method: "PATCH",
                              json: { roleIds: [e.target.value] },
                            }),
                          "Role changed and the person was signed out",
                        )
                      }
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        run(
                          () =>
                            apiFetch(`/api/v1/admin/staff/${s.id}`, {
                              method: "PATCH",
                              json: {
                                status: s.status === "ACTIVE" ? "BLOCKED" : "ACTIVE",
                              },
                            }),
                          s.status === "ACTIVE" ? "Blocked and signed out" : "Unblocked",
                        )
                      }
                    >
                      {s.status === "ACTIVE" ? "Block" : "Unblock"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setResetFor(resetFor === s.id ? null : s.id)}
                    >
                      Reset password
                    </Button>
                  </>
                ) : null}
              </div>
            </div>
            {resetFor === s.id ? (
              <form
                className="flex flex-wrap items-end gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(
                    () =>
                      apiFetch(`/api/v1/admin/staff/${s.id}`, {
                        method: "PUT",
                        json: { password: newPass },
                      }),
                    "Password reset and signed out",
                  ).then((ok) => {
                    if (ok) {
                      setNewPass("");
                      setResetFor(null);
                    }
                  });
                }}
              >
                <Field id={`np-${s.id}`} label="New password">
                  <Input
                    id={`np-${s.id}`}
                    type="password"
                    autoComplete="new-password"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    required
                  />
                </Field>
                <Button type="submit" size="sm" disabled={busy}>
                  Set password
                </Button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RoleManager({
  roles,
  allPermissions,
  canGrant,
}: {
  roles: RoleRow[];
  allPermissions: string[];
  canGrant: string[];
}) {
  const { busy, run } = useDo();
  const [f, setF] = useState({
    key: "",
    label: "",
    perms: new Set<string>(["admin.access"]),
  });
  const toggle = (p: string) =>
    setF((x) => {
      const n = new Set(x.perms);
      if (n.has(p)) n.delete(p);
      else n.add(p);
      return { ...x, perms: n };
    });

  return (
    <div className="space-y-10">
      <form
        className="border-line bg-surface space-y-4 rounded-lg border p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void run(
            () =>
              apiFetch("/api/v1/admin/roles", {
                method: "POST",
                json: { key: f.key, label: f.label, permissions: [...f.perms] },
              }),
            "Role created",
          ).then(
            (ok) => ok && setF({ key: "", label: "", perms: new Set(["admin.access"]) }),
          );
        }}
      >
        <h2 className="font-heading text-xl">New custom role</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="r-key" label="Key (lowercase, e.g. stock_clerk)">
            <Input
              id="r-key"
              value={f.key}
              onChange={(e) => setF({ ...f, key: e.target.value })}
              required
            />
          </Field>
          <Field id="r-label" label="Name">
            <Input
              id="r-label"
              value={f.label}
              onChange={(e) => setF({ ...f, label: e.target.value })}
              required
            />
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Permissions you can grant</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {allPermissions.map((p) => {
              const can = canGrant.includes(p);
              return (
                <label
                  key={p}
                  className={`flex items-center gap-2 text-sm ${can ? "" : "opacity-40"}`}
                >
                  <input
                    type="checkbox"
                    className="accent-wine"
                    disabled={!can}
                    checked={f.perms.has(p)}
                    onChange={() => toggle(p)}
                  />
                  {p}
                </label>
              );
            })}
          </div>
        </fieldset>
        <Button type="submit" disabled={busy}>
          Create role
        </Button>
      </form>

      <ul className="space-y-3">
        {roles.map((r) => (
          <li
            key={r.id}
            className="border-line bg-surface flex flex-wrap items-start justify-between gap-3 rounded-lg border p-4"
          >
            <div>
              <p className="font-medium">
                {r.label}{" "}
                <span className="text-ink-muted font-mono text-xs">{r.key}</span>{" "}
                {r.isSystem ? <Badge>built-in</Badge> : null}
              </p>
              <p className="text-ink-muted mt-1 text-xs">
                {r.permissions.includes("*")
                  ? "Everything"
                  : r.permissions.join(", ") || "No permissions"}
              </p>
            </div>
            {!r.isSystem ? (
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  if (confirm(`Delete the role "${r.label}"?`))
                    void run(
                      () => apiFetch(`/api/v1/admin/roles/${r.id}`, { method: "DELETE" }),
                      "Role deleted",
                    );
                }}
              >
                Delete
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
