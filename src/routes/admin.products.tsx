import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Product } from "@/lib/store";
import { isLowStock } from "@/lib/inventory";

export const Route = createFileRoute("/admin/products")({ component: Products });

function Products() {
  const child = useMatch({ from: "/admin/products/$id", shouldThrow: false });
  const { data = [] } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () =>
      ((
        await supabase
          .from("products")
          .select("*, product_images(*), product_variants(*)")
          .order("sort_order")
      ).data ?? []) as Product[],
  });
  if (child) return <Outlet />;
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-4xl uppercase">Products</h1>
        <Button asChild>
          <Link to="/admin/products/$id" params={{ id: "new" }}>
            <Plus className="h-4 w-4" />
            Add product
          </Link>
        </Button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Every pair sells at the fixed store price (set in Settings).
      </p>
      <div className="mt-6 grid gap-3">
        {data.map((p) => {
          const img = [...p.product_images]
            .sort((a, b) => a.sort_order - b.sort_order)
            .find((m) => m.kind === "image");
          return (
            <Link
              key={p.id}
              to="/admin/products/$id"
              params={{ id: p.id }}
              className="flex items-center gap-4 border border-border bg-card p-3 hover:bg-secondary"
            >
              <div className="h-14 w-20 bg-muted">
                {img && <img src={img.url} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="flex-1">
                <p className="font-semibold">{p.name_en}</p>
                <p className="text-xs text-muted-foreground">
                  {p.product_images.length} media · {p.product_variants.length} variants
                </p>
                <p
                  className={`mt-1 text-xs font-semibold ${isLowStock(p.stock_quantity) ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {p.stock_quantity === 0
                    ? "Stock: 0"
                    : isLowStock(p.stock_quantity)
                      ? `Low stock — only ${p.stock_quantity} left`
                      : `Stock: ${p.stock_quantity}`}
                </p>
              </div>
              <div className="flex gap-2 text-[10px] font-bold uppercase">
                {p.is_featured && <span className="bg-accent px-2 py-1">Featured</span>}
                {!p.is_published && <span className="bg-muted px-2 py-1">Hidden</span>}
                {!p.in_stock && (
                  <span className="bg-destructive px-2 py-1 text-destructive-foreground">
                    Out of stock
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
