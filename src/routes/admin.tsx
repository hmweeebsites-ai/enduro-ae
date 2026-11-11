import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, LogOut, Package, Settings, ShoppingCart, Star } from "lucide-react";
import { useEffect } from "react";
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
  useEffect(() => {
    const ch = supabase
      .channel(`orders-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, (p) => {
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
    { to: "/admin/reviews", label: "Reviews", icon: Star },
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
        <Outlet />
      </main>
    </div>
  );
}
