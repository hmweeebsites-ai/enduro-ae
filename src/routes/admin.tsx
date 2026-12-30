import { createFileRoute, Link, Outlet, redirect, useNavigate, useMatch } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { FolderTree, LayoutDashboard, LogOut, Package, Settings, ShoppingCart, Star, Truck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadPrefs, playChime, savePrefs, type AlertPrefs } from "@/lib/order-alert";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({ meta: [{ title: "Admin — ENDURO.AE" }, { name: "robots", content: "noindex" }] }),
  beforeLoad: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw redirect({ to: "/admin/login" });
    const { data: ok } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (!ok) throw redirect({ to: "/admin/login" });
    return { adminEmail: user.email };
  },
  component: AdminLayout,
});

function AdminLayout() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const { adminEmail } = Route.useRouteContext();
  const [pending, setPending] = useState<{ id: string; order_number: string }[]>([]);
  const [prefs, setPrefs] = useState<AlertPrefs>({ enabled: true, volume: 0.8 });
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  useEffect(() => setPrefs(loadPrefs()), []);
  const updatePrefs = (p: AlertPrefs) => {
    setPrefs(p);
    savePrefs(p);
  };
  const openMatch = useMatch({ from: "/admin/orders/$id", shouldThrow: false });
  const openId = openMatch?.params.id;
  useEffect(() => {
    if (openId) setPending((p) => p.filter((x) => x.id !== openId));
  }, [openId]);
  const hasPending = pending.length > 0;
  useEffect(() => {
    if (!hasPending) return;
    const ring = () => prefsRef.current.enabled && playChime(prefsRef.current.volume);
    ring();
    const t = setInterval(ring, 3000);
    return () => clearInterval(t);
  }, [hasPending]);
  useEffect(() => {
    const ch = supabase
      .channel(`orders-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, (p) => {
        const o = p.new as { id: string; order_number: string };
        setPending((x) => (x.some((y) => y.id === o.id) ? x : [...x, { id: o.id, order_number: o.order_number }]));
        toast.success(`New order ${(p.new as { order_number: string }).order_number}`, {
          duration: 10000,
        });
        qc.invalidateQueries({ queryKey: ["admin"] });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, () =>
        qc.invalidateQueries({ queryKey: ["admin"] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc]);
  const links = [
    { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
    { to: "/admin/products", label: "Products", icon: Package },
    { to: "/admin/categories", label: "Categories", icon: FolderTree },
    { to: "/admin/reviews", label: "Reviews", icon: Star },
    { to: "/admin/shipping", label: "Shipping & Delivery", icon: Truck },
    { to: "/admin/settings", label: "Settings", icon: Settings },
  ] as const;
  return (
    <div dir="ltr" className="flex min-h-screen flex-col bg-background md:flex-row">
      <aside className="bg-sidebar text-sidebar-foreground md:w-60 md:shrink-0">
        <div className="flex items-center justify-between p-5 md:block">
          <Link to="/" className="font-display text-2xl">
            ENDURO<span className="text-sidebar-primary">.AE</span>
          </Link>
          <p className="hidden text-xs opacity-60 md:mt-1 md:block">{adminEmail}</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: "exact" in l }}
              className="flex items-center gap-3 whitespace-nowrap rounded px-3 py-2 text-sm opacity-80 hover:bg-sidebar-accent"
              activeProps={{ className: "bg-sidebar-accent opacity-100" }}
            >
              <l.icon className="h-4 w-4" />
              {l.label}
            </Link>
          ))}
          <div className="flex items-center gap-2 rounded px-3 py-2 text-xs opacity-80">
            <button
              aria-label={prefs.enabled ? "Turn order sound off" : "Turn order sound on"}
              onClick={() => {
                const p = { ...prefs, enabled: !prefs.enabled };
                updatePrefs(p);
                if (p.enabled) playChime(p.volume);
              }}
            >
              {prefs.enabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              aria-label="Order sound volume"
              value={Math.round(prefs.volume * 100)}
              disabled={!prefs.enabled}
              onChange={(e) => updatePrefs({ ...prefs, volume: Number(e.target.value) / 100 })}
              onPointerUp={() => playChime(prefs.volume)}
              className="w-24 accent-[var(--sidebar-primary)]"
            />
          </div>
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              nav({ to: "/admin/login" });
            }}
            className="flex items-center gap-3 rounded px-3 py-2 text-sm opacity-60 hover:bg-sidebar-accent"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-10">
        {hasPending && (
          <div role="alert" className="mb-6 flex flex-wrap items-center gap-3 border-2 border-primary bg-accent p-4">
            <Bell className="h-5 w-5 animate-pulse" />
            <p className="font-semibold uppercase tracking-wider">NEW ORDER RECEIVED</p>
            <div className="flex flex-wrap gap-2">
              {pending.map((o) => (
                <Link key={o.id} to="/admin/orders/$id" params={{ id: o.id }} className="underline underline-offset-4">
                  {o.order_number}
                </Link>
              ))}
            </div>
            <Button size="sm" className="ml-auto" onClick={() => setPending([])}>
              Acknowledge
            </Button>
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}
