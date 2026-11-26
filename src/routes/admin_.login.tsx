import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin_/login")({
  ssr: false,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },{ title: "Admin sign in — ENDURO.AE" }, { name: "robots", content: "noindex" }],
  }),
  component: Login,
});

/** Owner signs in with a UAE mobile number; it maps to an internal login address. */
function toLoginEmail(v: string) {
  let d = v.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (!d.startsWith("971")) d = "971" + d;
  return `${d}@admin.enduro.ae`;
}

function Login() {
  const nav = useNavigate();
  const [phone, setPhone] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: toLoginEmail(phone),
        password: pw,
      });
      if (error) throw new Error("Wrong phone number or password");
      const { data: u } = await supabase.auth.getUser();
      const { data: ok } = await supabase.rpc("has_role", {
        _user_id: u.user?.id ?? "",
        _role: "admin",
      });
      if (!ok) {
        await supabase.auth.signOut();
        throw new Error("This account does not have admin access.");
      }
      nav({ to: "/admin" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir="ltr" className="flex min-h-screen items-center justify-center bg-ink px-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-card p-8">
        <p className="font-display text-3xl">
          ENDURO<span className="text-sand">.AE</span>
        </p>
        <h1 className="mt-2 font-sans text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Admin sign in
        </h1>
        <div className="mt-8 grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="ph">Phone number</Label>
            <Input
              id="ph"
              type="tel"
              inputMode="tel"
              required
              placeholder="05X XXX XXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="pw">Password</Label>
            <Input
              id="pw"
              type="password"
              required
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
          </div>
          <Button disabled={busy}>{busy ? "…" : "Sign in"}</Button>
        </div>
      </form>
    </div>
  );
}
