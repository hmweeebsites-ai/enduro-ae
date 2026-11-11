import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { STATUS_EN } from "@/components/admin/labels";
import { formatAED } from "@/lib/pricing";

export const Route = createFileRoute("/admin/")({ component: Overview });

function Overview() {
  const { data: orders = [] } = useQuery({
    queryKey: ["admin", "orders-all"],
    queryFn: async () =>
      (
        await supabase
          .from("orders")
          .select(
            "id, order_number, customer_name, status, payment_status, total, is_seen, created_at",
          )
          .order("created_at", { ascending: false })
      ).data ?? [],
  });
  const c = (f: (o: (typeof orders)[number]) => boolean) => orders.filter(f).length;
  const stats = [
    ["Total orders", orders.length],
    ["New (unseen)", c((o) => !o.is_seen)],
    ["Pending", c((o) => o.status === "received")],
    [
      "Confirmed / in progress",
      c((o) => ["confirmed", "preparing", "shipped", "out_for_delivery"].includes(o.status)),
    ],
    ["Completed", c((o) => o.status === "delivered")],
    ["Cancelled", c((o) => o.status === "cancelled")],
    [
      "Verified paid sales",
      formatAED(
        orders
          .filter((o) => o.payment_status === "paid" && o.status !== "cancelled")
          .reduce((s, o) => s + Number(o.total), 0),
      ),
    ],
  ] as const;
  return (
    <div>
      <h1 className="text-4xl uppercase">Overview</h1>
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([l, v]) => (
          <div key={l} className="border border-border bg-card p-5">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">{l}</p>
            <p className="mt-2 text-3xl font-bold">{v}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Sales only count orders marked paid. Cash on delivery orders become paid when you set
        payment to “paid”.
      </p>
      <h2 className="mt-12 text-2xl uppercase">Recent orders</h2>
      <div className="mt-4 divide-y divide-border border border-border bg-card">
        {orders.slice(0, 10).map((o) => (
          <Link
            key={o.id}
            to="/admin/orders/$id"
            params={{ id: o.id }}
            className="flex items-center justify-between gap-4 p-4 text-sm hover:bg-secondary"
          >
            <span className="flex items-center gap-2 font-semibold">
              {!o.is_seen && (
                <span className="rounded bg-accent px-2 py-0.5 text-[10px] uppercase">New</span>
              )}
              {o.order_number}
            </span>
            <span className="hidden flex-1 md:block">{o.customer_name}</span>
            <span className="text-muted-foreground">{STATUS_EN[o.status]}</span>
            <span>{formatAED(Number(o.total))}</span>
          </Link>
        ))}
        {!orders.length && <p className="p-6 text-sm text-muted-foreground">No orders yet.</p>}
      </div>
    </div>
  );
}
