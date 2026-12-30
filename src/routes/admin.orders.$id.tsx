import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { PAY_METHOD_EN } from "@/components/admin/labels";
import {
  OrderStatusBadge,
  OrderStatusSelect,
  PaymentStatusBadge,
  PaymentStatusSelect,
} from "@/components/admin/OrderStatusControls";
import { formatAED } from "@/lib/pricing";
import { settingsQuery, waLink } from "@/lib/store";

export const Route = createFileRoute("/admin/orders/$id")({ component: OrderDetail });

function OrderDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { data: o, refetch } = useQuery({
    queryKey: ["admin", "order", id],
    queryFn: async () =>
      (await supabase.from("orders").select("*, order_items(*)").eq("id", id).single()).data,
  });
  const { data: s } = useQuery(settingsQuery);
  const [notes, setNotes] = useState("");
  useEffect(() => {
    if (o) {
      setNotes(o.internal_notes ?? "");
      if (!o.is_seen)
        supabase
          .from("orders")
          .update({ is_seen: true })
          .eq("id", id)
          .then(() => qc.invalidateQueries({ queryKey: ["admin"] }));
    }
  }, [o?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!o) return <p>Loading…</p>;
  const upd = async (patch: {
    status?: string;
    internal_notes?: string;
  }) => {
    const { error } = await supabase
      .from("orders")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Saved");
      refetch();
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["product"] });
    }
  };
  const saved = () => {
    refetch();
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product"] });
  };
  const when = (d: string | null) => (d ? new Date(d).toLocaleString() : "not changed yet");
  const msg = `Hello ${o.customer_name}, this is ENDURO.AE about your order ${o.order_number} (AED ${o.total}).`;
  return (
    <div className="max-w-4xl">
      <Link to="/admin/orders" className="text-sm underline">
        ← Orders
      </Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl uppercase">{o.order_number}</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <a href={waLink(o.phone, msg)} target="_blank" rel="noreferrer">
              WhatsApp customer
            </a>
          </Button>
          {o.status !== "cancelled" && (
            <Button
              variant="destructive"
              onClick={() => confirm("Cancel this order and return its items to stock?") && upd({ status: "cancelled" })}
            >
              Cancel order & restock
            </Button>
          )}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{new Date(o.created_at).toLocaleString()}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <OrderStatusBadge status={o.status} />
        <PaymentStatusBadge paymentStatus={o.payment_status} />
      </div>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="border border-border bg-card p-5 text-sm">
          <h2 className="mb-3 font-sans text-xs font-bold uppercase tracking-widest">Customer</h2>
          <p className="font-semibold">{o.customer_name}</p>
          <p>{o.phone}</p>
          {o.email && <p>{o.email}</p>}
          <p className="mt-3">{o.address}</p>
          <p>
            {o.area}, {o.emirate}
            {o.country ? `, ${o.country}` : ""}
          </p>
          {o.delivery_notes && (
            <p className="mt-3 italic text-muted-foreground">“{o.delivery_notes}”</p>
          )}
        </section>
        <section className="grid gap-4 border border-border bg-card p-5 text-sm">
          <label className="grid gap-1">
            <span className="text-xs font-bold uppercase tracking-widest">Order status</span>
<OrderStatusSelect order={o} onSaved={saved} />
            <span className="text-xs text-muted-foreground">
              Last updated: {when(o.status_updated_at)}
            </span>
          </label>
          <label className="grid gap-1">
            <span className="text-xs font-bold uppercase tracking-widest">Payment method</span>
            <span className="text-base font-semibold">{PAY_METHOD_EN[o.payment_method] ?? o.payment_method}</span>
            <span className="mt-2 text-xs font-bold uppercase tracking-widest">Payment status</span>
<PaymentStatusSelect order={o} onSaved={saved} />
            <span className="text-xs text-muted-foreground">
              Last updated: {when(o.payment_status_updated_at)}
            </span>
            {o.payment_method === "cod" && (
              <span className="text-xs text-muted-foreground">
                Keep as Unpaid until the cash is collected, then set to Paid.
              </span>
            )}
            {o.payment_method === "online" && (
              <span className="text-xs text-muted-foreground">
                Send payment details via WhatsApp after confirming the order. Set to Paid only after verifying payment was received.
              </span>
            )}
            {o.payment_method === "ziina" && (
              <span className="grid gap-1 text-xs text-muted-foreground">
                <span>Ziina updates this after verified payment. Only change it manually if you have confirmed the money was received.</span>
                <span>Ziina payment ID: {o.payment_reference ?? "— (customer has not opened the payment page)"}</span>
                <span>Ziina status: {o.payment_provider_status ?? "—"}</span>
                <span>
                  Amount confirmed by Ziina:{" "}
                  {o.payment_amount != null ? formatAED(Number(o.payment_amount)) : "—"}
                  {o.paid_at ? ` on ${new Date(o.paid_at).toLocaleString()}` : ""}
                </span>
              </span>
            )}
          </label>
        </section>
      </div>
      <section className="mt-6 border border-border bg-card">
        {o.order_items.map((i) => (
          <div
            key={i.id}
            className="flex items-center gap-4 border-b border-border p-4 text-sm last:border-0"
          >
            {i.image_url && <img src={i.image_url} alt="" className="h-12 w-16 object-cover" />}
            <div className="flex-1">
              <p className="font-semibold">{i.product_name}</p>
              {i.variant_name && <p className="text-muted-foreground">{i.variant_name}</p>}
            </div>
            <span>
              {i.quantity} × {formatAED(Number(i.unit_price))}
            </span>
          </div>
        ))}
        <div className="grid gap-1 bg-secondary p-4 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatAED(Number(o.subtotal))}</span>
          </div>
          <div className="flex justify-between">
            <span>Delivery</span>
            <span>{formatAED(Number(o.delivery_fee))}</span>
          </div>
          <div className="flex justify-between font-bold">
            <span>Total</span>
            <span>{formatAED(Number(o.total))}</span>
          </div>
        </div>
      </section>
      <section className="mt-6">
        <h2 className="mb-2 font-sans text-xs font-bold uppercase tracking-widest">
          Internal notes
        </h2>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} />
        <Button className="mt-2" onClick={() => upd({ internal_notes: notes })}>
          Save notes
        </Button>
      </section>
      {s?.whatsapp_number === "" && (
        <p className="mt-6 text-xs text-muted-foreground">
          Tip: add your WhatsApp number in Settings so customers can message you from the
          confirmation page.
        </p>
      )}
    </div>
  );
}
