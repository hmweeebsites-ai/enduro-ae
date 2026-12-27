import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PaymentStatusSelect } from "@/components/admin/OrderStatusControls";
const { update, eq } = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ update }) },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
afterEach(() => vi.restoreAllMocks());
it("allows manual payment confirmation for Ziina but never saves Paid unless the admin confirms receipt", async () => {
  update.mockReturnValue({ eq });
  eq.mockResolvedValue({ error: null });
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const onSaved = vi.fn();
  render(<PaymentStatusSelect order={{ id: "test", order_number: "TEST", status: "received", payment_status: "pending", payment_method: "ziina" }} onSaved={onSaved} />);
  const control = screen.getByRole("combobox", { name: "Payment status for TEST" });
  expect(control).not.toBeDisabled();
  fireEvent.change(control, { target: { value: "paid" } });
  expect(confirm).toHaveBeenCalled();
  expect(update).not.toHaveBeenCalled();
  confirm.mockReturnValue(true);
  fireEvent.change(control, { target: { value: "paid" } });
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(update).toHaveBeenCalledWith(expect.objectContaining({ payment_status: "paid" }));
  expect(update.mock.calls[0]?.[0]).not.toHaveProperty("status");
});
