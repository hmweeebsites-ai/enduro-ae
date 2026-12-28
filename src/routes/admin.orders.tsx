import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import {
  ACTIVE_STATUSES,
  ORDER_GROUPS,
  PAY_GROUPS,
  PAY_METHOD_EN,
  type OrderGroup,
  type PayGroup,
} from "@/components/admin/labels";
import {
  OrderStatusBadge,
  OrderStatusSelect,
  PaymentStatusBadge,
  PaymentStatusSelect,
} from "@/components/admin/OrderStatusControls";
import { formatAED, normalizePhone } from "@/lib/pricing";

export const Route = createFileRoute("/admin/orders")({ component: Orders });

function Orders() {
  const child = useMatch({ from: "/admin/orders/$id", shouldThrow: false });
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<OrderGroup | "">("");
  const [asc, setAsc] = useState(false);
  const [tab, setTab] = useState<"active" | "archived">("active");
  const [pay, setPay] = useState<PayGroup | "">("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const { data: orders = [] } = useQuery({
    queryKey: ["admin", "orders", status, asc, tab, pay],
    queryFn: async () => {
      let x = supabase
        .from("orders")
        .select(
          "id, order_number, customer_name, phone, phone_normalized, emirate, status, payment_method, payment_status, total, is_seen, created_at, status_updated_at, payment_status_updated_at",
        )
        .order("created_at", { ascending: asc });
      if (status === "active") x = x.in("status", ACTIVE_STATUSES);
      else if (status)
        x = x.eq("status", ORDER_GROUPS.find((g) => g.key === status)?.value ?? status);
      if (pay === "paid") x = x.eq("payment_status", "paid");
      else if (pay === "unpaid") x = x.neq("payment_status", "paid");
      x = tab === "archived" ? x.not("archived_at", "is", null) : x.is("archived_at", null);
      return (await x).data ?? [];
    },
  });
  if (child) return <Outlet />;
  const refresh = () => {
    setSel(new Set());
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product"] });
  };
  const run = async (ids: string[], action: "archive" | "restore" | "delete") => {
    if (!ids.length) return;
    if (
      action === "delete" &&
      !confirm(
        `Permanently delete ${ids.length} order(s)? This CANNOT be undone. All customer, item and payment details will be lost forever. Items of orders that were not delivered or cancelled go back into stock.`,
      )
    )
      return;
    setBusy(true);
    let error;
    if (action === "delete") {
      // One delete: the database removes the items with the order and returns the
      // stock of any order that was still open (not delivered or cancelled).
      error = (await supabase.from("orders").delete().in("id", ids)).error;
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
          placeholder="Search order number or customer name"
          aria-label="Search orders"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-xs"
        />
        <select
          aria-label="Filter by order status"
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderGroup | "")}
          className="h-10 border border-input bg-background px-3 text-sm"
        >
          <option value="">All order statuses</option>
          {ORDER_GROUPS.map((g) => (
            <option key={g.key} value={g.key}>
              {g.label}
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
          aria-label="Filter by payment status"
          value={pay}
          onChange={(e) => setPay(e.target.value as PayGroup | "")}
          className="h-10 border border-input bg-background px-3 text-sm"
        >
          <option value="">All payment statuses</option>
          {PAY_GROUPS.map((g) => (
            <option key={g.key} value={g.key}>
              {g.label}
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
      <label className="mt-6 flex w-fit items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={list.length > 0 && list.every((o) => sel.has(o.id))}
          onChange={(e) => setSel(e.target.checked ? new Set(list.map((o) => o.id)) : new Set())}
        />
        Select all ({list.length})
      </label>
      <ul className="mt-3 grid gap-3">
        {list.map((o) => {
          const latest = [o.status_updated_at, o.payment_status_updated_at]
            .filter((d): d is string => !!d)
            .sort()
            .pop();
          return (
            <li
              key={o.id}
              data-testid="order-card"
              className={`border border-border p-4 text-sm ${!o.is_seen ? "bg-accent/40" : "bg-card"}`}
            >
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  aria-label={`Select ${o.order_number}`}
                  checked={sel.has(o.id)}
                  onChange={() => toggle(o.id)}
                />
                <div className="min-w-0">
                  <Link
                    to="/admin/orders/$id"
                    params={{ id: o.id }}
                    className="text-base font-semibold underline-offset-4 hover:underline"
                  >
                    {!o.is_seen && "● "}
                    {o.order_number}
                  </Link>
                  <p className="truncate">
                    {o.customer_name} · {o.phone}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(o.created_at).toLocaleString()}
                  </p>
                  <p className="text-xs">
                    <span className="text-muted-foreground">Payment method: </span>
                    <span className="font-semibold">
                      {PAY_METHOD_EN[o.payment_method] ?? o.payment_method}
                    </span>
                  </p>
                </div>
                <span className="shrink-0 text-base font-bold">{formatAED(Number(o.total))}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <OrderStatusBadge status={o.status} />
                <PaymentStatusBadge paymentStatus={o.payment_status} />
                <span className="text-xs text-muted-foreground">
                  {latest
                    ? `Status last updated ${new Date(latest).toLocaleString()}`
                    : "Status not changed yet"}
                </span>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
                <label className="grid min-w-0 gap-1">
                  <span className="text-xs font-bold uppercase tracking-widest">Order status</span>
                  <OrderStatusSelect order={o} onSaved={refresh} />
                </label>
                <label className="grid min-w-0 gap-1">
                  <span className="text-xs font-bold uppercase tracking-widest">Payment status</span>
                  <PaymentStatusSelect order={o} onSaved={refresh} />
                </label>
                <div className="flex gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link to="/admin/orders/$id" params={{ id: o.id }}>
                      Details
                    </Link>
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => run([o.id], tab === "active" ? "archive" : "restore")}>
                    {tab === "active" ? "Archive" : "Restore"}
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={() => run([o.id], "delete")}>
                    Delete
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {!list.length && (
        <p className="mt-3 border border-border bg-card p-6 text-sm text-muted-foreground">No orders.</p>
      )}
    </div>
  );
}
