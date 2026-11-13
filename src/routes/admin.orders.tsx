import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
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
  const { data: orders = [] } = useQuery({
    queryKey: ["admin", "orders", status, asc],
    queryFn: async () => {
      let x = supabase
        .from("orders")
        .select(
          "id, order_number, customer_name, phone, phone_normalized, emirate, status, payment_method, payment_status, total, is_seen, created_at",
        )
        .order("created_at", { ascending: asc });
      if (status) x = x.eq("status", status);
      return (await x).data ?? [];
    },
  });
  if (child) return <Outlet />;
  const s = q.trim().toLowerCase();
  const list = s
    ? orders.filter(
        (o) =>
          o.order_number.toLowerCase().includes(s) ||
          (normalizePhone(s) && o.phone_normalized.includes(normalizePhone(s))),
      )
    : orders;
  return (
    <div>
      <h1 className="text-4xl uppercase">Orders</h1>
      <div className="mt-6 flex flex-wrap gap-3">
        <Input
          placeholder="Search order # or phone"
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
      </div>
      <div className="mt-6 overflow-x-auto border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left text-xs uppercase tracking-wider">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Status</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Total</th>
              <th className="p-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {list.map((o) => (
              <tr key={o.id} className={!o.is_seen ? "bg-accent/40" : ""}>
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
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="p-6 text-sm text-muted-foreground">No orders.</p>}
      </div>
    </div>
  );
}
