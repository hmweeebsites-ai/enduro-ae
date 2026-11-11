import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin_/login")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Admin sign in — ENDURO.AE" }, { name: "robots", content: "noindex" }],
  }),
  component: Login,
});

function Login() {
  const nav = useNavigate();
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [noAdmin, setNoAdmin] = useState(false);
  const [mode, setMode] = useState<"in" | "up">("in");
  useEffect(() => {
    supabase.rpc("admin_exists").then(({ data }) => setNoAdmin(data === false));
  }, []);

  const finish = async () => {
    const { data: ok } = await supabase.rpc("claim_first_admin");
    if (!ok) {
      await supabase.auth.signOut();
      toast.error("This account does not have admin access.");
      return;
    }
    nav({ to: "/admin" });
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = toLoginEmail(id);
    setBusy(true);
    try {
      if (mode === "up") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: pw,
          options: { emailRedirectTo: `${window.location.origin}/admin/login` },
        });
        if (error) throw error;
        if (!data.session) {
          toast.success("Check your email to confirm, then sign in here.");
          setMode("in");
          return;
        }
        await finish();
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
        if (error) throw error;
        await finish();
      }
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
          {mode === "in" ? "Admin sign in" : "Create owner account"}
        </h1>
        <div className="mt-8 grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="e">Phone or email</Label>
            <Input id="e" type="text" required value={id} onChange={(e) => setId(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p">Password</Label>
            <Input
              id="p"
              type="password"
              required
              minLength={8}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
          </div>
          <Button disabled={busy}>
            {busy ? "…" : mode === "in" ? "Sign in" : "Create account"}
          </Button>
        </div>
        {noAdmin && (
          <p className="mt-6 text-xs text-muted-foreground">
            No owner account exists yet. The first account to sign in becomes the store owner.{" "}
            <button
              type="button"
              className="underline"
              onClick={() => setMode(mode === "in" ? "up" : "in")}
            >
              {mode === "in" ? "Create owner account" : "I already have an account"}
            </button>
          </p>
        )}
      </form>
    </div>
  );
}

/** Owner can sign in with a UAE mobile number; it maps to an internal login address. */
function toLoginEmail(v: string) {
  const t = v.trim();
  if (t.includes("@")) return t;
  let d = t.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (!d.startsWith("971")) d = "971" + d;
  return `${d}@admin.enduro.ae`;
}
