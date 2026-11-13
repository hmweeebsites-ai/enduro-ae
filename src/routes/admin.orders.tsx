import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { STATUSES, STATUS_EN, PAY_METHOD_EN, PAY_STATUS_EN } from "@/components/admin/labels";
import { formatAED, normalizePhone } from "@/lib/pricing";

export const Route = createFileRoute("/admin/orders")({ component: Orders });

function Orders() {
  const child = useMatch({ from: "/admin/orders/$id", shouldThrow: false });
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [asc, setAsc] = useState(false);
  const [tab, setTab] = useState<"active" | "archived">("active");
  const [pay, setPay] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const { data: orders = [] } = useQuery({
    queryKey: ["admin", "orders", status, asc, tab, pay],
    queryFn: async () => {
      let x = supabase
        .from("orders")
        .select(
          "id, order_number, customer_name, phone, phone_normalized, emirate, status, payment_method, payment_status, total, is_seen, created_at",
        )
        .order("created_at", { ascending: asc });
      if (status) x = x.eq("status", status);
      if (pay) x = x.eq("payment_status", pay);
      x = tab === "archived" ? x.not("archived_at", "is", null) : x.is("archived_at", null);
      return (await x).data ?? [];
    },
  });
  if (child) return <Outlet />;
  const refresh = () => {
    setSel(new Set());
    qc.invalidateQueries({ queryKey: ["admin"] });
  };
  const run = async (ids: string[], action: "archive" | "restore" | "delete") => {
    if (!ids.length) return;
    if (
      action === "delete" &&
      !confirm(
        `Permanently delete ${ids.length} order(s)? This CANNOT be undone. All customer, item and payment details will be lost forever.`,
      )
    )
      return;
    setBusy(true);
    let error;
    if (action === "delete") {
      error = (await supabase.from("order_items").delete().in("order_id", ids)).error;
      if (!error) error = (await supabase.from("orders").delete().in("id", ids)).error;
    } else {
      error = (
        await supabase
          .from("orders")
          .update({ archived_at: action === "archive" ? new Date().toISOString() : null })
          .in("id", ids)
      ).error;
    }
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(
      `${ids.length} order(s) ${action === "archive" ? "archived" : action === "restore" ? "restored" : "deleted"}`,
    );
    refresh();
  };
  const toggle = (id: string) =>
    setSel((p) => {
      const n = new Set(p);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  const s = q.trim().toLowerCase();
  const list = s
    ? orders.filter(
        (o) =>
          o.order_number.toLowerCase().includes(s) ||
          o.customer_name.toLowerCase().includes(s) ||
          (normalizePhone(s) && o.phone_normalized.includes(normalizePhone(s))),
      )
    : orders;
  return (
    <div>
      <h1 className="text-4xl uppercase">Orders</h1>
      <div className="mt-6 flex gap-2 border-b border-border">
        {(["active", "archived"] as const).map((t) => (
          <button
            key={t}
            onClick={() => {
              setTab(t);
              setSel(new Set());
            }}
            className={`-mb-px border-b-2 px-4 py-2 text-sm uppercase tracking-wider ${tab === t ? "border-primary font-semibold" : "border-transparent text-muted-foreground"}`}
          >
            {t === "active" ? "Active Orders" : "Archived Orders"}
          </button>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Input
          placeholder="Search order #, name or phone"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-xs"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 border border-input bg-background px-3 text-sm"
        >
          <option value="">All statuses</option>
          {STATUSES.map((x) => (
            <option key={x} value={x}>
              {STATUS_EN[x]}
            </option>
          ))}
        </select>
        <select
          value={asc ? "old" : "new"}
          onChange={(e) => setAsc(e.target.value === "old")}
          className="h-10 border border-input bg-background px-3 text-sm"
        >
          <option value="new">Newest first</option>
          <option value="old">Oldest first</option>
        </select>
        <select
          value={pay}
          onChange={(e) => setPay(e.target.value)}
          className="h-10 border border-input bg-background px-3 text-sm"
        >
          <option value="">All payments</option>
          {Object.entries(PAY_STATUS_EN).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      {sel.size > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <span>{sel.size} selected</span>
          {tab === "active" ? (
            <Button size="sm" disabled={busy} onClick={() => run([...sel], "archive")}>Archive selected</Button>
          ) : (
            <Button size="sm" disabled={busy} onClick={() => run([...sel], "restore")}>Restore selected</Button>
          )}
          <Button size="sm" variant="destructive" disabled={busy} onClick={() => run([...sel], "delete")}>Delete selected</Button>
        </div>
      )}
      <div className="mt-6 overflow-x-auto border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left text-xs uppercase tracking-wider">
            <tr>
              <th className="p-3">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={list.length > 0 && list.every((o) => sel.has(o.id))}
                  onChange={(e) => setSel(e.target.checked ? new Set(list.map((o) => o.id)) : new Set())}
                />
              </th>
              <th className="p-3">Order</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Status</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Total</th>
              <th className="p-3">Date</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {list.map((o) => (
              <tr key={o.id} className={!o.is_seen ? "bg-accent/40" : ""}>
                <td className="p-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${o.order_number}`}
                    checked={sel.has(o.id)}
                    onChange={() => toggle(o.id)}
                  />
                </td>
                <td className="p-3 font-semibold">
                  <Link
                    to="/admin/orders/$id"
                    params={{ id: o.id }}
                    className="underline-offset-4 hover:underline"
                  >
                    {!o.is_seen && "● "}
                    {o.order_number}
                  </Link>
                </td>
                <td className="p-3">{o.customer_name}</td>
                <td className="p-3">{o.phone}</td>
                <td className="p-3">{STATUS_EN[o.status]}</td>
                <td className="p-3">
                  {PAY_METHOD_EN[o.payment_method] ?? o.payment_method} · {PAY_STATUS_EN[o.payment_status] ?? o.payment_status}
                </td>
                <td className="p-3">{formatAED(Number(o.total))}</td>
                <td className="p-3 text-muted-foreground">
                  {new Date(o.created_at).toLocaleString()}
                </td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => run([o.id], tab === "active" ? "archive" : "restore")}>
                      {tab === "active" ? "Archive" : "Restore"}
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={() => run([o.id], "delete")}>
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="p-6 text-sm text-muted-foreground">No orders.</p>}
      </div>
    </div>
  );
}
