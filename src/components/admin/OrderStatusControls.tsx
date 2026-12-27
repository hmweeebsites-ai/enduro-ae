import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { setOrderPaymentStatus } from "@/lib/ziina.functions";
import {
  ORDER_GROUPS,
  PAY_GROUPS,
  orderGroup,
  payGroup,
  type OrderGroup,
  type PayGroup,
} from "./labels";

const TONE: Record<OrderGroup | PayGroup, string> = {
  new: "border-sky-600/40 bg-sky-500/15 text-sky-700 dark:text-sky-300",
  active: "border-amber-600/40 bg-amber-500/15 text-amber-700 dark:text-amber-300",
  completed: "border-emerald-600/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  cancelled: "border-red-600/40 bg-red-500/15 text-red-700 dark:text-red-300",
  paid: "border-emerald-600/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  unpaid: "border-orange-600/40 bg-orange-500/15 text-orange-700 dark:text-orange-300",
};
const badge =
  "inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold";

export function OrderStatusBadge({ status }: { status: string }) {
  const g = orderGroup(status);
  return (
    <span className={`${badge} ${TONE[g]}`} data-testid="order-status-badge">
      {ORDER_GROUPS.find((x) => x.key === g)?.label}
    </span>
  );
}

export function PaymentStatusBadge({ paymentStatus }: { paymentStatus: string }) {
  const g = payGroup(paymentStatus);
  return (
    <span className={`${badge} ${TONE[g]}`} data-testid="payment-status-badge">
      {PAY_GROUPS.find((x) => x.key === g)?.label}
    </span>
  );
}

type OrderRef = {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
};

async function save(id: string, patch: { status?: string }) {
  const { error } = await supabase
    .from("orders")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    toast.error(error.message);
    return false;
  }
  toast.success("Saved");
  return true;
}

const selectClass =
  "h-10 w-full min-w-0 border border-input bg-background px-3 text-sm disabled:opacity-60";

export function OrderStatusSelect({ order, onSaved }: { order: OrderRef; onSaved: () => void }) {
  const current = orderGroup(order.status);
  return (
    <select
      aria-label={`Order status for ${order.order_number}`}
      value={current}
      className={selectClass}
      onChange={async (e) => {
        const next = ORDER_GROUPS.find((g) => g.key === e.target.value);
        if (!next || next.key === current) return;
        if (
          next.key === "cancelled" &&
          !confirm("Cancel this order and return its items to stock?")
        )
          return;
        if (await save(order.id, { status: next.value })) onSaved();
      }}
    >
      {ORDER_GROUPS.map((g) => (
        <option key={g.key} value={g.key}>
          {g.label}
        </option>
      ))}
    </select>
  );
}

export function PaymentStatusSelect({ order, onSaved }: { order: OrderRef; onSaved: () => void }) {
  const current = payGroup(order.payment_status);
  // Payment status is saved by the server, which re-checks the admin role and records who changed it.
  const setPayment = useServerFn(setOrderPaymentStatus);
  return (
    <select
      aria-label={`Payment status for ${order.order_number}`}
      value={current}
      className={selectClass}
      onChange={async (e) => {
        const next = PAY_GROUPS.find((g) => g.key === e.target.value);
        if (!next || next.key === current) return;
        if (
          next.key === "paid" &&
          !confirm("Mark this order as Paid? Only do this after you have received the money.")
        )
          return;
        try {
          await setPayment({
            data: { orderId: order.id, paymentStatus: next.key === "paid" ? "paid" : "pending" },
          });
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not save the payment status");
          return;
        }
        toast.success("Saved");
        onSaved();
      }}
    >
      {PAY_GROUPS.map((g) => (
        <option key={g.key} value={g.key}>
          {g.label}
        </option>
      ))}
    </select>
  );
}
